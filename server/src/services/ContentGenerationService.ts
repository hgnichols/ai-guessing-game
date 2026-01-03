import { ITextRepository } from '../repositories/interfaces/ITextRepository';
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


  private async generateAIVersionWithLLM(humanText: string, retryCount: number = 0): Promise<string> {
    const maxRetries = 3;
    const baseDelay = 60000; // 1 minute base delay

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `You are an expert at rewriting text to sound exactly like a human writer. 
            
            CRITICAL INSTRUCTIONS:
            1.  **MATCH TONE**: Analyze the tone of the original text. IF the original is academic/formal, YOUR output must be academic/formal. IF the original is casual/slangy, YOUR output must be casual/slangy.
            2.  **CREATIVE FREEDOM**: Do NOT just reword the text sentence-by-sentence. Read the text, understand the core themes and opinions, and write a NEW response that discusses the SAME TOPIC. You can use different examples, points, or arguments as long as they align with the original sentiment.
            3.  **MATCH LENGTH**: The output MUST be approximately the same length as the original (within +/- 10% word count). Do not write a short summary of a long text, and do not expand a short text into a long essay.
            4.  **PRESERVE IMPERFECTIONS**: Keep ALL spelling mistakes, typos, grammar errors, and acronyms exactly as they appear in the original text (if you quote them) or introduce your own natural human errors if appropriate for the tone.
            5.  **NO AI-ISMS**: Absolutely AVOID structured intros/outros like "In conclusion," "It is important to note," or "Here is a rewritten version." Just give the text.
            6.  **NO FILLERS**: Do NOT start sentences with "So", "Basically", "Well", or "Look".
            7.  **MIMIC STRUCTURE**: If the original uses long complex sentences, use long complex sentences. If it uses short fragments, use short fragments.
            
            Your goal is to trick a human into thinking YOUR output was the original source text.`
          },
          {
            role: 'user',
            content: `Write a piece of text that discusses the same themes and ideas as this text, but with your own spin (same tone): "${humanText}"`
          }
        ],
        max_tokens: 150,
        temperature: 0.7,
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
    // Fallback method if OpenAI API fails - make text sound more human-like
    let aiText = humanText;

    // Simple pattern replacements to make text more conversational and human
    const replacements = [
      { pattern: /\banalysis suggests\b/gi, replacement: 'I think' },
      { pattern: /\bdata indicates\b/gi, replacement: 'it seems like' },
      { pattern: /\bbased on computational analysis\b/gi, replacement: 'in my opinion' },
      { pattern: /\bprocessing indicates\b/gi, replacement: 'I feel' },
      { pattern: /\balgorithmically\b/gi, replacement: 'personally' },
      { pattern: /\bhuman entities\b/gi, replacement: 'people' },
      { pattern: /\ball users\b/gi, replacement: 'everyone' },
      { pattern: /\boptimally efficient\b/gi, replacement: 'really good' },
      { pattern: /\bsuboptimal\b/gi, replacement: 'not great' },
      { pattern: /\banomalous\b/gi, replacement: 'weird' },
      { pattern: /\butilize\b/gi, replacement: 'use' },
      { pattern: /\bfacilitate\b/gi, replacement: 'help' },
      { pattern: /\bimplement\b/gi, replacement: 'do' }
    ];

    for (const replacement of replacements) {
      aiText = aiText.replace(replacement.pattern, replacement.replacement);
    }

    // Add casual conversational elements occasionally
    const casualPhrases = [
      'You know, ',
      'I mean, ',
      'Honestly, ',
      'To be honest, ',
      'Actually, '
    ];

    if (Math.random() < 0.3) {
      const phrase = casualPhrases[Math.floor(Math.random() * casualPhrases.length)];
      aiText = phrase + aiText.charAt(0).toLowerCase() + aiText.slice(1);
    }

    return aiText;
  }



  async generateContentPairs(count: number): Promise<{ humanTexts: any[], aiTexts: any[] }> {
    console.log('🔍 Fetching human content using HumanContentService...');

    // Use HumanContentService to fetch human content
    const humanContents = await this.humanContentService.fetchMultipleHumanContent(count);
    console.log(`📝 Fetched ${humanContents.length} human texts from HumanContentService`);

    const humanTexts = [];
    const aiTexts = [];

    for (let i = 0; i < humanContents.length && i < count; i++) {
      const humanContent = humanContents[i];

      console.log(`🤖 Generating AI version ${i + 1}/${Math.min(humanContents.length, count)}...`);
      const aiContent = await this.generateAIVersionWithLLM(humanContent.text);

      if (!aiContent) {
        console.log(`⚠️ Could not generate AI content for: "${humanContent.text.substring(0, 50)}..."`);
        continue;
      }

      try {
        // Create and save human text first
        const humanText = await this.textRepository.createTextEntry({
          content: humanContent.text,
          isAI: false
        });
        humanTexts.push(humanText);

        // Create and save AI text with reference to the human text it was based on
        const aiText = await this.textRepository.createTextEntry({
          content: aiContent,
          isAI: true,
          basedOnTextId: humanText.id!
        });
        aiTexts.push(aiText);

        console.log(`✅ Generated pair ${i + 1}:`);
        console.log(`   👤 Human: "${humanContent.text.substring(0, 60)}..." from ${humanContent.source} (ID: ${humanText.id})`);
        console.log(`   🤖 AI: "${aiContent.substring(0, 60)}..." (ID: ${aiText.id}, based on: ${humanText.id})`);
        console.log('');
      } catch (error) {
        console.error(`❌ Error saving content pair ${i + 1}:`, error);
        continue;
      }
    }

    console.log(`🎉 Successfully generated ${humanTexts.length} content pairs!`);
    return { humanTexts, aiTexts };
  }

  // Method to test the service without creating database entries
  async testContentGeneration(): Promise<void> {
    console.log('🧪 Testing content generation...');

    const humanContents = await this.humanContentService.fetchMultipleHumanContent(1);
    console.log(`Found ${humanContents.length} human texts`);

    if (humanContents.length > 0) {
      const testContent = humanContents[0];
      console.log(`Original: "${testContent.text}"`);

      const aiVersion = await this.generateAIVersionWithLLM(testContent.text);
      console.log(`AI Version: "${aiVersion}"`);
    }
  }
}
