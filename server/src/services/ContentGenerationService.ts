import { ITextRepository } from '../repositories/interfaces/ITextRepository';
import axios from 'axios';
import OpenAI from 'openai';
import { HumanContentService } from './HumanContentService';

export class ContentGenerationService {
  private openai: OpenAI;
  private humanContentService: HumanContentService;

  constructor(private textRepository: ITextRepository) {
    // Initialize OpenAI client
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || '',
    });
    
    // Initialize human content service
    this.humanContentService = new HumanContentService();
  }

  // List of Reddit APIs to scrape for human-written content
  private contentSources = [
    'https://www.reddit.com/r/showerthoughts.json?limit=50',
    'https://www.reddit.com/r/unpopularopinion.json?limit=50',
    'https://www.reddit.com/r/todayilearned.json?limit=50',
    'https://www.reddit.com/r/mildlyinteresting.json?limit=50',
    'https://www.reddit.com/r/casualconversation.json?limit=50',
    'https://www.reddit.com/r/nostupidquestions.json?limit=50',
    'https://www.reddit.com/r/offmychest.json?limit=50',
    'https://www.reddit.com/r/confession.json?limit=50',
    'https://www.reddit.com/r/trueoffmychest.json?limit=50',
    'https://www.reddit.com/r/changemyview.json?limit=50',
    'https://www.reddit.com/r/askreddit.json?limit=50',
    'https://www.reddit.com/r/relationships.json?limit=50',
    'https://www.reddit.com/r/advice.json?limit=50',
    'https://www.reddit.com/r/personalfinance.json?limit=50',
    'https://www.reddit.com/r/getmotivated.json?limit=50',
    'https://www.reddit.com/r/decidingtobebetter.json?limit=50',
    'https://www.reddit.com/r/self.json?limit=50',
    'https://www.reddit.com/r/socialskills.json?limit=50',
    'https://www.reddit.com/r/productivity.json?limit=50'
  ];

  async scrapeHumanContent(): Promise<string[]> {
    const humanTexts: string[] = [];
    
    // Get existing content from database to avoid duplicates
    const existingContent = await this.getExistingContentForDuplicateCheck();
    console.log(`📚 Found ${existingContent.size} existing texts in database for duplicate checking`);
    
    try {
      console.log('📖 Fetching structured content from multiple quality sources...');
      
      // Fetch content from various human sources with size constraints
      const humanContents = await this.humanContentService.fetchMultipleHumanContent(15);
      
      for (const humanContent of humanContents) {
        // Validate content meets our constraints
        const validation = this.humanContentService.validateText(humanContent.text);
        if (!validation.valid) {
          console.warn(`❌ Content validation failed: ${validation.reason}`);
          continue;
        }
        
        // Check for duplicates
        if (!this.isDuplicateContent(humanContent.text, existingContent)) {
          humanTexts.push(humanContent.text);
          existingContent.add(this.normalizeContentForComparison(humanContent.text));
          console.log(`✅ Added: "${humanContent.text.substring(0, 60)}..." from ${humanContent.source}`);
        } else {
          console.log(`🚫 Duplicate found: "${humanContent.text.substring(0, 60)}..."`);
        }
      }
      
    } catch (error) {
      console.error('Error fetching human content:', error);
    }

    // If content fetching fails or we don't have enough content, fall back to backup texts
    if (humanTexts.length < 5) {
      console.log(`⚠️ Only found ${humanTexts.length} quality texts, adding backup content...`);
      const backupTexts = await this.getUniqueBackupHumanTexts(existingContent);
      humanTexts.push(...backupTexts);
    }

    // Remove duplicates and return up to 15 texts
    const uniqueTexts = [...new Set(humanTexts)];
    console.log(`🎯 Collected ${uniqueTexts.length} unique structured texts (${humanTexts.length - uniqueTexts.length} duplicates removed)`);
    return uniqueTexts.slice(0, 15);
  }

  private cleanHumanText(text: string): string {
    // Clean and normalize text content
    text = text.replace(/\n+/g, ' '); // Replace newlines with spaces
    text = text.replace(/\s+/g, ' '); // Normalize whitespace
    text = text.replace(/[""]/g, '"'); // Normalize quotes
    text = text.replace(/['']/g, "'"); // Normalize apostrophes
    text = text.trim();
    
    // Remove any HTML entities that might have slipped through
    text = text.replace(/&[a-zA-Z0-9#]+;/g, ' ');
    text = text.replace(/\s+/g, ' ').trim();
    
    // Check minimum length based on new constraints
    if (text.length < 100) {
      return '';
    }
    
    return text;
  }

  private async generateAIVersionWithLLM(humanText: string, retryCount: number = 0): Promise<string> {
    const maxRetries = 3;
    const baseDelay = 60000; // 1 minute base delay
    
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'Rewrite text to sound like it was written by AI trying to sound human. Keep it natural and conversational.'
          },
          {
            role: 'user',
            content: `Rewrite this to sound human-like: "${humanText}"`
          }
        ],
        max_tokens: 60,
        temperature: 0.5,
      });

      const aiText = response.choices[0]?.message?.content?.trim();
      return aiText || this.generateFallbackAIVersion(humanText);
    } catch (error) {
      const errorMessage = (error as Error).message;
      
      // Check if it's a quota/rate limit error
      if (errorMessage.includes('429') || errorMessage.includes('quota') || errorMessage.includes('rate limit')) {
        if (retryCount < maxRetries) {
          const delay = baseDelay * Math.pow(2, retryCount); // Exponential backoff
          console.log(`⏳ OpenAI quota limit hit. Waiting ${delay / 1000} seconds before retry ${retryCount + 1}/${maxRetries}...`);
          
          await this.sleep(delay);
          return this.generateAIVersionWithLLM(humanText, retryCount + 1);
        } else {
          console.warn('⚠️ Max retries reached for OpenAI API, using fallback method');
          return this.generateFallbackAIVersion(humanText);
        }
      } else {
        // For other errors, use fallback immediately
        console.warn('❌ OpenAI API error (non-quota), using fallback method:', errorMessage);
        return this.generateFallbackAIVersion(humanText);
      }
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private generateFallbackAIVersion(humanText: string): string {
    // Fallback method if OpenAI API fails
    let aiText = humanText;
    
    // Simple pattern replacements
    const replacements = [
      { pattern: /I think/gi, replacement: 'Analysis suggests' },
      { pattern: /I believe/gi, replacement: 'Data indicates' },
      { pattern: /In my opinion/gi, replacement: 'Based on computational analysis' },
      { pattern: /I feel/gi, replacement: 'Processing indicates' },
      { pattern: /personally/gi, replacement: 'algorithmically' },
      { pattern: /people/gi, replacement: 'human entities' },
      { pattern: /everyone/gi, replacement: 'all users' },
      { pattern: /amazing/gi, replacement: 'optimally efficient' },
      { pattern: /terrible/gi, replacement: 'suboptimal' },
      { pattern: /weird/gi, replacement: 'anomalous' }
    ];
    
    for (const replacement of replacements) {
      aiText = aiText.replace(replacement.pattern, replacement.replacement);
    }
    
    // Add AI-style prefix
    const prefixes = [
      'System analysis indicates that ',
      'Computational models suggest ',
      'Data processing reveals that ',
      'Algorithm evaluation shows '
    ];
    
    if (Math.random() < 0.4) {
      const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
      aiText = prefix + aiText.charAt(0).toLowerCase() + aiText.slice(1);
    }
    
    return aiText;
  }

  private async getExistingContentForDuplicateCheck(): Promise<Set<string>> {
    try {
      // Get all existing human texts from database
      const existingTexts = await this.textRepository.getAllTextEntries({ isAI: false });
      const contentSet = new Set<string>();
      
      for (const text of existingTexts) {
        contentSet.add(this.normalizeContentForComparison(text.content));
      }
      
      return contentSet;
    } catch (error) {
      console.warn('Failed to fetch existing content for duplicate checking:', error);
      return new Set<string>();
    }
  }

  private normalizeContentForComparison(content: string): string {
    // Normalize content for comparison by removing punctuation, extra spaces, and converting to lowercase
    return content
      .toLowerCase()
      .replace(/[^\w\s]/g, '') // Remove punctuation
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  }

  private isDuplicateContent(newContent: string, existingContent: Set<string>): boolean {
    const normalizedNew = this.normalizeContentForComparison(newContent);
    
    // Check exact match
    if (existingContent.has(normalizedNew)) {
      console.log(`🚫 Exact duplicate found: "${newContent.substring(0, 50)}..."`);
      return true;
    }
    
    // Check for substantial similarity (80% or more similar)
    for (const existing of existingContent) {
      const similarity = this.calculateSimilarity(normalizedNew, existing);
      if (similarity > 0.8) {
        console.log(`🚫 Similar content found (${Math.round(similarity * 100)}% similar): "${newContent.substring(0, 50)}..."`);
        return true;
      }
    }
    
    return false;
  }

  private calculateSimilarity(str1: string, str2: string): number {
    // Simple similarity calculation using Jaccard similarity of words
    const words1 = new Set(str1.split(' '));
    const words2 = new Set(str2.split(' '));
    
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    
    return intersection.size / union.size;
  }

  private async getUniqueBackupHumanTexts(existingContent: Set<string>): Promise<string[]> {
    const allBackupTexts = [
      "The concept of artificial intelligence has evolved dramatically over the past few decades, moving from science fiction fantasies to practical applications that touch nearly every aspect of our daily lives. What began as simple rule-based systems has transformed into sophisticated neural networks capable of learning, adapting, and making decisions that sometimes surprise even their creators.",
      "Human psychology reveals fascinating patterns in how we process information and make decisions. Research has shown that our brains often rely on mental shortcuts, called heuristics, which help us navigate complex situations quickly but can sometimes lead us astray. Understanding these cognitive biases can help us make better choices in both personal and professional contexts.",
      "The history of scientific discovery is filled with moments when conventional wisdom was overturned by careful observation and bold thinking. From Galileo's telescope revealing the moons of Jupiter to Darwin's insights about evolution, progress often comes from questioning what we think we know and being willing to follow evidence wherever it leads.",
      "Climate change represents one of the most complex challenges facing humanity today, involving intricate interactions between atmospheric chemistry, ocean currents, and biological systems. The scientific consensus is clear about the human role in recent warming, but the specific impacts and timelines remain areas of active research and debate among experts.",
      "The development of language is one of humanity's most remarkable achievements, allowing us to share complex ideas across time and space. Linguists continue to debate how language evolved, whether it emerged gradually or in sudden leaps, and what this tells us about the nature of human consciousness and our capacity for abstract thought.",
      "Modern medicine has transformed human health outcomes in ways that would seem miraculous to previous generations. Vaccines have eliminated diseases that once killed millions, antibiotics have made routine surgeries safe, and imaging technologies allow doctors to see inside the human body without making a single incision.",
      "The internet has fundamentally changed how we access information, communicate with others, and understand the world around us. What started as a military communication network has become a global platform that connects billions of people, enabling everything from instant messaging to collaborative scientific research.",
      "Urban planning faces unprecedented challenges as more people move to cities around the world. Planners must balance the need for housing, transportation, green spaces, and economic opportunities while considering environmental sustainability and quality of life for residents from diverse backgrounds and income levels.",
      "The study of economics helps us understand how societies allocate scarce resources and make collective decisions about production, distribution, and consumption. Economic theories attempt to explain everything from individual purchasing decisions to global trade patterns, though real-world outcomes often prove more complex than models predict.",
      "Educational systems around the world are grappling with how to prepare students for a rapidly changing job market while also fostering critical thinking, creativity, and civic engagement. The rise of online learning, artificial intelligence, and automation is forcing educators to reconsider traditional approaches to teaching and assessment."
    ];
    
    // Filter out texts that are too similar to existing content
    const uniqueBackupTexts = allBackupTexts.filter(text =>
      !this.isDuplicateContent(text, existingContent)
    );
    
    // Shuffle and return up to 10 unique backup texts
    return uniqueBackupTexts.sort(() => Math.random() - 0.5).slice(0, 10);
  }


  async generateContentPairs(count: number): Promise<{ humanTexts: any[], aiTexts: any[] }> {
    console.log('🔍 Scraping human content from the internet...');
    
    // Get existing content for comprehensive duplicate checking
    const existingHumanContent = await this.getExistingContentForDuplicateCheck();
    const existingAIContent = await this.getExistingAIContentForDuplicateCheck();
    console.log(`📚 Found ${existingHumanContent.size} existing human texts and ${existingAIContent.size} existing AI texts`);
    
    // Scrape human content with enhanced duplicate checking
    const scrapedTexts = await this.scrapeHumanContentWithStrictDuplicateCheck(existingHumanContent);
    console.log(`📝 Scraped ${scrapedTexts.length} unique human texts after duplicate checking`);
    
    // If we don't have enough unique content, try to get more from different sources
    if (scrapedTexts.length < count) {
      console.log(`⚠️ Only found ${scrapedTexts.length} unique texts, need ${count}. Using backup content...`);
      const backupTexts = await this.getUniqueBackupHumanTexts(existingHumanContent);
      scrapedTexts.push(...backupTexts.slice(0, count - scrapedTexts.length));
    }
    
    const humanTexts = [];
    const aiTexts = [];
    
    const textsToProcess = scrapedTexts.slice(0, count);
    
    for (let i = 0; i < textsToProcess.length; i++) {
      const humanContent = textsToProcess[i];
      
      console.log(`🤖 Generating AI version ${i + 1}/${textsToProcess.length}...`);
      let finalAIContent = await this.generateUniqueAIContent(humanContent, existingAIContent);
      
      if (!finalAIContent) {
        console.log(`⚠️ Could not generate unique AI content for: "${humanContent.substring(0, 50)}..."`);
        continue;
      }
      
      try {
        // Create and save human text first
        const humanText = await this.textRepository.createTextEntry({
          content: humanContent,
          isAI: false
        });
        humanTexts.push(humanText);
        
        // Add to existing content to prevent duplicates in this session
        existingHumanContent.add(this.normalizeContentForComparison(humanContent));
        
        // Create and save AI text with reference to the human text it was based on
        const aiText = await this.textRepository.createTextEntry({
          content: finalAIContent,
          isAI: true,
          basedOnTextId: humanText.id!
        });
        aiTexts.push(aiText);
        
        // Add to existing AI content to prevent duplicates in this session
        existingAIContent.add(this.normalizeContentForComparison(finalAIContent));
        
        console.log(`✅ Generated pair ${i + 1}:`);
        console.log(`   👤 Human: "${humanContent}" (ID: ${humanText.id})`);
        console.log(`   🤖 AI: "${finalAIContent}" (ID: ${aiText.id}, based on: ${humanText.id})`);
        console.log('');
      } catch (error) {
        console.error(`❌ Error saving content pair ${i + 1}:`, error);
        continue;
      }
    }
    
    console.log(`🎉 Successfully generated ${humanTexts.length} content pairs!`);
    return { humanTexts, aiTexts };
  }

  private async getExistingAIContentForDuplicateCheck(): Promise<Set<string>> {
    try {
      // Get all existing AI texts from database
      const existingTexts = await this.textRepository.getAllTextEntries({ isAI: true });
      const contentSet = new Set<string>();
      
      for (const text of existingTexts) {
        contentSet.add(this.normalizeContentForComparison(text.content));
      }
      
      return contentSet;
    } catch (error) {
      console.warn('Failed to fetch existing AI content for duplicate checking:', error);
      return new Set<string>();
    }
  }

  private async scrapeHumanContentWithStrictDuplicateCheck(existingContent: Set<string>): Promise<string[]> {
    const humanTexts: string[] = [];
    
    try {
      // Randomize content sources to get more variety
      const shuffledSources = [...this.contentSources].sort(() => Math.random() - 0.5);
      
      for (const source of shuffledSources) {
        try {
          const response = await axios.get(source, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            },
            timeout: 10000
          });

          if (response.data && response.data.data && response.data.data.children) {
            const posts = response.data.data.children;
            
            // Randomize posts to avoid always getting the same top posts
            const shuffledPosts = [...posts].sort(() => Math.random() - 0.5);
            
            for (const post of shuffledPosts) {
              const title = post.data.title;
              const selftext = post.data.selftext;
              
              // Use title if it's substantial, otherwise use selftext
              let content = title;
              if (selftext && selftext.length > title.length && selftext.length < 300) {
                content = selftext;
              }
              
              // Filter out very short or very long content
              if (content && content.length > 20 && content.length < 250) {
                // Clean up the content
                content = this.cleanHumanText(content);
                if (content && !this.isDuplicateContent(content, existingContent)) {
                  humanTexts.push(content);
                  // Add to existing content set to avoid duplicates within this session
                  existingContent.add(this.normalizeContentForComparison(content));
                  
                  // Stop if we have enough unique content
                  if (humanTexts.length >= 20) {
                    break;
                  }
                }
              }
            }
          }
        } catch (error) {
          console.warn(`Failed to scrape from ${source}:`, (error as Error).message);
          continue;
        }
        
        // Stop if we have enough unique content
        if (humanTexts.length >= 20) {
          break;
        }
      }
    } catch (error) {
      console.error('Error scraping content:', error);
    }

    console.log(`🎯 Found ${humanTexts.length} unique texts after strict duplicate checking`);
    return humanTexts;
  }

  private async generateUniqueAIContent(humanContent: string, existingAIContent: Set<string>): Promise<string | null> {
    const maxAttempts = 3;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const aiContent = await this.generateAIVersionWithLLM(humanContent);
        
        if (!this.isDuplicateContent(aiContent, existingAIContent)) {
          return aiContent;
        }
        
        console.log(`⚠️ AI content attempt ${attempt} was duplicate, trying again...`);
      } catch (error) {
        console.warn(`Error generating AI content attempt ${attempt}:`, error);
      }
    }
    
    console.log(`❌ Could not generate unique AI content after ${maxAttempts} attempts`);
    return null;
  }


  // Method to test the service without creating database entries
  async testContentGeneration(): Promise<void> {
    console.log('🧪 Testing content generation...');
    
    const scrapedTexts = await this.scrapeHumanContent();
    console.log(`Found ${scrapedTexts.length} human texts`);
    
    if (scrapedTexts.length > 0) {
      const testText = scrapedTexts[0];
      console.log(`Original: "${testText}"`);
      
      const aiVersion = await this.generateAIVersionWithLLM(testText);
      console.log(`AI Version: "${aiVersion}"`);
    }
  }
}