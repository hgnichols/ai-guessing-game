import axios from 'axios';
import * as cheerio from 'cheerio';

export interface HumanContent {
  text: string;
  source: string;
  type: 'medium' | 'arxiv' | 'goodreads' | 'reddit' | 'fallback';
  url?: string;
  title?: string;
  author?: string;
}

export interface ContentConstraints {
  minLength: number;
  maxLength: number;
  minWords: number;
  maxWords: number;
}

export class HumanContentService {
  private readonly constraints: ContentConstraints = {
    minLength: 100,    // Minimum 100 characters
    maxLength: 800,    // Maximum 800 characters
    minWords: 15,      // Minimum 15 words
    maxWords: 150      // Maximum 150 words
  };

  private readonly sources = {
    // Medium RSS feeds for different topics
    medium: [
      'https://medium.com/feed/tag/technology',
      'https://medium.com/feed/tag/science',
      'https://medium.com/feed/tag/psychology',
      'https://medium.com/feed/tag/philosophy',
      'https://medium.com/feed/tag/history',
      'https://medium.com/feed/tag/culture',
      'https://medium.com/feed/tag/education',
      'https://medium.com/feed/tag/health'
    ],
    
    // arXiv API for academic abstracts
    arxiv: 'http://export.arxiv.org/api/query?search_query=all&start=0&max_results=50&sortBy=submittedDate&sortOrder=descending',
    
    // Reddit for long-form educational content
    reddit: [
      'https://www.reddit.com/r/explainlikeimfive.json?limit=25',
      'https://www.reddit.com/r/askhistorians.json?limit=25',
      'https://www.reddit.com/r/askscience.json?limit=25',
      'https://www.reddit.com/r/todayilearned.json?limit=25',
      'https://www.reddit.com/r/depthhub.json?limit=25'
    ]
  };

  private readonly fallbackContent = [
    {
      text: "The concept of artificial intelligence has evolved dramatically over the past few decades, moving from science fiction fantasies to practical applications that touch nearly every aspect of our daily lives. What began as simple rule-based systems has transformed into sophisticated neural networks capable of learning, adapting, and making decisions that sometimes surprise even their creators.",
      source: "Technology Analysis - Fallback Content",
      type: 'fallback' as const
    },
    {
      text: "Human psychology reveals fascinating patterns in how we process information and make decisions. Research has shown that our brains often rely on mental shortcuts, called heuristics, which help us navigate complex situations quickly but can sometimes lead us astray. Understanding these cognitive biases can help us make better choices in both personal and professional contexts.",
      source: "Psychology Research - Fallback Content", 
      type: 'fallback' as const
    },
    {
      text: "The history of scientific discovery is filled with moments when conventional wisdom was overturned by careful observation and bold thinking. From Galileo's telescope revealing the moons of Jupiter to Darwin's insights about evolution, progress often comes from questioning what we think we know and being willing to follow evidence wherever it leads.",
      source: "Science History - Fallback Content",
      type: 'fallback' as const
    },
    {
      text: "Climate change represents one of the most complex challenges facing humanity today, involving intricate interactions between atmospheric chemistry, ocean currents, and biological systems. The scientific consensus is clear about the human role in recent warming, but the specific impacts and timelines remain areas of active research and debate among experts.",
      source: "Environmental Science - Fallback Content",
      type: 'fallback' as const
    },
    {
      text: "The development of language is one of humanity's most remarkable achievements, allowing us to share complex ideas across time and space. Linguists continue to debate how language evolved, whether it emerged gradually or in sudden leaps, and what this tells us about the nature of human consciousness and our capacity for abstract thought.",
      source: "Linguistics Research - Fallback Content",
      type: 'fallback' as const
    }
  ];

  /**
   * Fetches a random human-written paragraph from various sources
   */
  async fetchRandomHumanContent(): Promise<HumanContent | null> {
    const sources = ['medium', 'arxiv', 'reddit'];
    const randomSource = sources[Math.floor(Math.random() * sources.length)];
    
    try {
      switch (randomSource) {
        case 'medium':
          return await this.fetchFromMedium();
        case 'arxiv':
          return await this.fetchFromArxiv();
        case 'reddit':
          return await this.fetchFromReddit();
        default:
          return this.getFallbackContent();
      }
    } catch (error) {
      console.warn(`Error fetching from ${randomSource}:`, (error as Error).message);
      return this.getFallbackContent();
    }
  }

  /**
   * Fetches multiple random human-written paragraphs
   */
  async fetchMultipleHumanContent(count: number): Promise<HumanContent[]> {
    const results: HumanContent[] = [];
    const maxAttempts = count * 3;
    let attempts = 0;
    
    while (results.length < count && attempts < maxAttempts) {
      attempts++;
      const content = await this.fetchRandomHumanContent();
      
      if (content && !this.isDuplicate(content.text, results)) {
        results.push(content);
        console.log(`✅ Added content ${results.length}/${count}: "${content.text.substring(0, 60)}..." from ${content.source}`);
      }
      
      // Add delay between requests
      if (attempts % 3 === 0) {
        await this.sleep(1000);
      }
    }
    
    // Fill remaining with fallback content
    while (results.length < count) {
      const fallback = this.getFallbackContent();
      if (!this.isDuplicate(fallback.text, results)) {
        results.push(fallback);
      } else {
        break;
      }
    }
    
    return results;
  }

  private async fetchFromMedium(): Promise<HumanContent | null> {
    const randomFeed = this.sources.medium[Math.floor(Math.random() * this.sources.medium.length)];
    
    const response = await axios.get(randomFeed, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });
    
    const $ = cheerio.load(response.data, { xmlMode: true });
    const items = $('item');
    
    if (items.length === 0) return null;
    
    const randomItem = items.eq(Math.floor(Math.random() * items.length));
    const title = randomItem.find('title').text();
    const description = randomItem.find('description').text();
    const link = randomItem.find('link').text();
    
    // Extract text from description (remove HTML)
    const descriptionDoc = cheerio.load(description);
    const textContent = descriptionDoc('*').text();
    const paragraphs = this.extractParagraphs(textContent);
    const validParagraphs = paragraphs.filter(p => this.meetsConstraints(p));
    
    if (validParagraphs.length === 0) return null;
    
    const selectedParagraph = validParagraphs[Math.floor(Math.random() * validParagraphs.length)];
    
    return {
      text: this.cleanText(selectedParagraph),
      source: `Medium - ${title}`,
      type: 'medium',
      url: link,
      title
    };
  }

  private async fetchFromArxiv(): Promise<HumanContent | null> {
    const response = await axios.get(this.sources.arxiv, {
      timeout: 10000
    });
    
    const $ = cheerio.load(response.data, { xmlMode: true });
    const entries = $('entry');
    
    if (entries.length === 0) return null;
    
    const randomEntry = entries.eq(Math.floor(Math.random() * entries.length));
    const title = randomEntry.find('title').text().trim();
    const summary = randomEntry.find('summary').text().trim();
    const authors = randomEntry.find('author name').map((_, el) => $(el).text()).get().join(', ');
    
    if (!this.meetsConstraints(summary)) return null;
    
    return {
      text: this.cleanText(summary),
      source: `arXiv - ${title}`,
      type: 'arxiv',
      title,
      author: authors
    };
  }

  private async fetchFromReddit(): Promise<HumanContent | null> {
    const randomSubreddit = this.sources.reddit[Math.floor(Math.random() * this.sources.reddit.length)];
    
    const response = await axios.get(randomSubreddit, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });
    
    if (!response.data?.data?.children) return null;
    
    const posts = response.data.data.children;
    const validPosts = posts.filter((post: any) => {
      const selftext = post.data.selftext;
      return selftext && selftext.length > 100 && selftext.length < 2000;
    });
    
    if (validPosts.length === 0) return null;
    
    const randomPost = validPosts[Math.floor(Math.random() * validPosts.length)];
    const title = randomPost.data.title;
    const selftext = randomPost.data.selftext;
    
    const paragraphs = this.extractParagraphs(selftext);
    const validParagraphs = paragraphs.filter(p => this.meetsConstraints(p));
    
    if (validParagraphs.length === 0) return null;
    
    const selectedParagraph = validParagraphs[Math.floor(Math.random() * validParagraphs.length)];
    
    return {
      text: this.cleanText(selectedParagraph),
      source: `Reddit - ${title}`,
      type: 'reddit',
      title
    };
  }

  private extractParagraphs(text: string): string[] {
    // Split by double newlines or periods followed by spaces
    const paragraphs = text.split(/\n\s*\n|\. {2,}/)
      .map(p => p.trim())
      .filter(p => p.length > 50);
    
    return paragraphs;
  }

  private meetsConstraints(text: string): boolean {
    const length = text.length;
    const wordCount = text.split(/\s+/).length;
    
    return (
      length >= this.constraints.minLength &&
      length <= this.constraints.maxLength &&
      wordCount >= this.constraints.minWords &&
      wordCount <= this.constraints.maxWords
    );
  }

  private cleanText(text: string): string {
    // Remove HTML entities and normalize
    text = text.replace(/&[a-zA-Z0-9#]+;/g, ' ');
    text = text.replace(/\s+/g, ' ');
    text = text.replace(/[""]/g, '"');
    text = text.replace(/['']/g, "'");
    text = text.trim();
    
    // Remove Reddit-specific formatting
    text = text.replace(/\[removed\]/gi, '');
    text = text.replace(/\[deleted\]/gi, '');
    text = text.replace(/EDIT:/gi, '');
    text = text.replace(/UPDATE:/gi, '');
    text = text.replace(/TL;DR:/gi, '');
    text = text.replace(/http[s]?:\/\/[^\s]+/gi, '');
    text = text.replace(/r\/\w+/gi, '');
    text = text.replace(/u\/\w+/gi, '');
    
    return text.trim();
  }

  private getFallbackContent(): HumanContent {
    const randomFallback = this.fallbackContent[Math.floor(Math.random() * this.fallbackContent.length)];
    return { ...randomFallback };
  }

  private isDuplicate(text: string, existing: HumanContent[]): boolean {
    const normalizedText = this.normalizeForComparison(text);
    return existing.some(content => 
      this.normalizeForComparison(content.text) === normalizedText
    );
  }

  private normalizeForComparison(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get content constraints for validation
   */
  getConstraints(): ContentConstraints {
    return { ...this.constraints };
  }

  /**
   * Validate if text meets the size constraints
   */
  validateText(text: string): { valid: boolean; reason?: string } {
    const length = text.length;
    const wordCount = text.split(/\s+/).length;
    
    if (length < this.constraints.minLength) {
      return { valid: false, reason: `Text too short (${length} chars, min: ${this.constraints.minLength})` };
    }
    
    if (length > this.constraints.maxLength) {
      return { valid: false, reason: `Text too long (${length} chars, max: ${this.constraints.maxLength})` };
    }
    
    if (wordCount < this.constraints.minWords) {
      return { valid: false, reason: `Too few words (${wordCount} words, min: ${this.constraints.minWords})` };
    }
    
    if (wordCount > this.constraints.maxWords) {
      return { valid: false, reason: `Too many words (${wordCount} words, max: ${this.constraints.maxWords})` };
    }
    
    return { valid: true };
  }
}