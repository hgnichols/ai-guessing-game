import { ITextRepository } from '../repositories/interfaces/ITextRepository';
import axios from 'axios';
import OpenAI from 'openai';

export class ContentGenerationService {
  private openai: OpenAI;

  constructor(private textRepository: ITextRepository) {
    // Initialize OpenAI client
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || '',
    });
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
            
            for (const post of shuffledPosts.slice(0, 5)) { // Take up to 5 posts from each subreddit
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
                }
              }
            }
          }
        } catch (error) {
          console.warn(`Failed to scrape from ${source}:`, (error as Error).message);
          continue;
        }
      }
    } catch (error) {
      console.error('Error scraping content:', error);
    }

    // If scraping fails or we don't have enough content, fall back to backup texts
    if (humanTexts.length < 5) {
      const backupTexts = await this.getUniqueBackupHumanTexts(existingContent);
      humanTexts.push(...backupTexts);
    }

    // Remove duplicates and return up to 15 texts
    const uniqueTexts = [...new Set(humanTexts)];
    console.log(`🎯 Scraped ${uniqueTexts.length} unique texts (${humanTexts.length - uniqueTexts.length} duplicates removed)`);
    return uniqueTexts.slice(0, 15);
  }

  private cleanHumanText(text: string): string {
    // Remove Reddit-specific formatting and unwanted content
    text = text.replace(/\[removed\]/gi, '');
    text = text.replace(/\[deleted\]/gi, '');
    text = text.replace(/EDIT:/gi, '');
    text = text.replace(/UPDATE:/gi, '');
    text = text.replace(/TL;DR:/gi, '');
    text = text.replace(/http[s]?:\/\/[^\s]+/gi, ''); // Remove URLs
    text = text.replace(/r\/\w+/gi, ''); // Remove subreddit references
    text = text.replace(/u\/\w+/gi, ''); // Remove user references
    text = text.replace(/\n+/g, ' '); // Replace newlines with spaces
    text = text.replace(/\s+/g, ' '); // Normalize whitespace
    text = text.trim();
    
    // Remove if it contains certain unwanted patterns
    if (text.includes('removed by moderator') || 
        text.includes('[removed]') || 
        text.includes('[deleted]') ||
        text.includes('nsfw') ||
        text.length < 20) {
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
      "I love the smell of coffee in the morning - it's like a warm hug for my soul.",
      "My grandmother's apple pie recipe has been passed down through three generations.",
      "The sunset painted the sky in brilliant oranges and purples tonight.",
      "After a long day at work, nothing beats curling up with a good book.",
      "My dog has this funny habit of tilting his head when I talk to him.",
      "The old bookstore on Main Street has character you can't find in chain stores.",
      "I still remember the excitement of riding my first bicycle as a kid.",
      "There's something magical about the first snowfall of winter.",
      "My mother's laugh is infectious and can light up any room.",
      "The farmer's market on Saturday mornings is where our community comes alive.",
      "I've noticed that people are much happier when they have something to look forward to.",
      "The best conversations happen late at night when everyone's guard is down.",
      "There's nothing quite like the feeling of accomplishing something you thought was impossible.",
      "I think we underestimate how much small acts of kindness can change someone's day.",
      "The sound of rain on the roof always makes me feel peaceful and content.",
      // Additional backup texts for more variety
      "Walking through the forest always clears my mind and helps me think better.",
      "My favorite childhood memory is building sandcastles at the beach with my siblings.",
      "There's something special about handwritten letters that emails just can't capture.",
      "The local diner serves the best pancakes I've ever tasted in my entire life.",
      "I find it fascinating how different cultures have unique ways of expressing hospitality.",
      "My cat has this adorable way of purring whenever I'm feeling stressed or anxious.",
      "The smell of fresh bread baking always reminds me of my childhood home.",
      "I believe that traveling opens your mind to new perspectives and possibilities.",
      "The sound of children laughing in the playground brings such joy to my heart.",
      "My favorite season is autumn because of the beautiful colors and crisp air.",
      "There's nothing quite like the satisfaction of growing your own vegetables in the garden.",
      "I love how music can instantly transport you back to a specific moment in time.",
      "The kindness of strangers during difficult times always restores my faith in humanity.",
      "My morning routine includes meditation and journaling to start the day with clarity.",
      "The local library has been my sanctuary since I was a young child.",
      "I enjoy watching thunderstorms from my window while drinking hot chocolate.",
      "The way my partner's eyes light up when they talk about their passions is beautiful.",
      "I've learned that the best friendships are built on shared laughter and understanding.",
      "There's something therapeutic about organizing and decluttering my living space.",
      "The first sip of perfectly brewed tea can make even the worst day feel manageable."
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