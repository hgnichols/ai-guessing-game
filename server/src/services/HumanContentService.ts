import axios from 'axios';
import * as cheerio from 'cheerio';

export interface HumanContent {
  text: string;
  source: string;
  type: 'wikipedia' | 'arxiv' | 'bbc' | 'gutenberg' | 'hackernews' | 'reddit' | 'fallback';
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
    // Wikipedia API for reliable, complete content
    wikipedia: {
      api: 'https://en.wikipedia.org/api/rest_v1/page/random/summary',
      categories: [
        'https://en.wikipedia.org/api/rest_v1/page/random/summary',
        'https://en.wikipedia.org/w/api.php?action=query&format=json&list=random&rnnamespace=0&rnlimit=10'
      ]
    },
    
    // BBC News RSS feeds for current events with alternative URLs
    bbc: [
      'https://feeds.bbci.co.uk/news/rss.xml',
      'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml',
      'https://feeds.bbci.co.uk/news/technology/rss.xml',
      'https://feeds.bbci.co.uk/news/health/rss.xml',
      'https://feeds.bbci.co.uk/news/education/rss.xml',
      // Alternative BBC feeds in case primary ones fail
      'http://feeds.bbci.co.uk/news/rss.xml',
      'http://feeds.bbci.co.uk/news/technology/rss.xml'
    ],
    
    // Project Gutenberg for classic literature
    gutenberg: {
      search: 'https://www.gutenberg.org/ebooks/search/?query=',
      topics: ['philosophy', 'science', 'history', 'literature', 'psychology']
    },
    
    // Hacker News for technology discussions
    hackernews: [
      'https://hacker-news.firebaseio.com/v0/topstories.json',
      'https://hacker-news.firebaseio.com/v0/beststories.json'
    ],
    
    // arXiv API for academic abstracts with alternative URLs
    arxiv: [
      'http://export.arxiv.org/api/query?search_query=all&start=0&max_results=50&sortBy=submittedDate&sortOrder=descending',
      'https://export.arxiv.org/api/query?search_query=all&start=0&max_results=50&sortBy=submittedDate&sortOrder=descending',
      'http://arxiv.org/api/query?search_query=all&start=0&max_results=50&sortBy=submittedDate&sortOrder=descending'
    ],
    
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
   * Fetches a random human-written paragraph from various sources with retry logic
   */
  async fetchRandomHumanContent(): Promise<HumanContent | null> {
    const sources = ['wikipedia', 'bbc', 'arxiv', 'hackernews', 'reddit', 'gutenberg'];
    const maxAttempts = 10; // Try up to 10 times across all sources
    let attempts = 0;
    
    while (attempts < maxAttempts) {
      attempts++;
      const randomSource = sources[Math.floor(Math.random() * sources.length)];
      
      try {
        let content: HumanContent | null = null;
        
        switch (randomSource) {
          case 'wikipedia':
            content = await this.fetchFromWikipedia();
            break;
          case 'bbc':
            content = await this.fetchFromBBC();
            break;
          case 'arxiv':
            content = await this.fetchFromArxiv();
            break;
          case 'hackernews':
            content = await this.fetchFromHackerNews();
            break;
          case 'reddit':
            content = await this.fetchFromReddit();
            break;
          case 'gutenberg':
            content = await this.fetchFromGutenberg();
            break;
        }
        
        if (content) {    
          console.log(`✅ Successfully fetched content from ${randomSource} on attempt ${attempts}`);
          return content;
        }
        
        console.log(`⚠️ No valid content from ${randomSource}, attempt ${attempts}/${maxAttempts}`);
        
        // Add small delay between attempts to be respectful to APIs
        if (attempts % 3 === 0) {
          await this.sleep(500);
        }
        
      } catch (error) {
        console.warn(`❌ Error fetching from ${randomSource} (attempt ${attempts}):`, (error as Error).message);
      }
    }
    
    console.log(`⚠️ All ${maxAttempts} attempts failed, using fallback content`);
    return this.getFallbackContent();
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

  private async fetchFromWikipedia(): Promise<HumanContent | null> {
    return this.fetchWithRetry(async () => {
      const response = await axios.get(this.sources.wikipedia.api, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 15000
      });
      
      if (!response.data || !response.data.extract) return null;
      
      const title = response.data.title;
      const extract = response.data.extract;
      const url = response.data.content_urls?.desktop?.page;
      
      // Split extract into paragraphs and find suitable ones
      const paragraphs = this.extractParagraphs(extract);
      const validParagraphs = paragraphs.filter(p => this.meetsConstraints(p));
      
      if (validParagraphs.length === 0) return null;
      
      const selectedParagraph = validParagraphs[Math.floor(Math.random() * validParagraphs.length)];
      
      return {
        text: this.cleanText(selectedParagraph),
        source: `Wikipedia - ${title}`,
        type: 'wikipedia',
        url,
        title
      };
    }, 'wikipedia');
  }

  private async fetchFromBBC(): Promise<HumanContent | null> {
    return this.fetchWithRetry(async () => {
      const randomFeed = this.sources.bbc[Math.floor(Math.random() * this.sources.bbc.length)];
      
      const response = await axios.get(randomFeed, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 15000
      });
      
      return this.processBBCResponse(response);
    }, 'bbc');
  }

  private async processBBCResponse(response: any): Promise<HumanContent | null> {
    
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
      source: `BBC News - ${title}`,
      type: 'bbc',
      url: link,
      title
    };
  }

  private async fetchFromHackerNews(): Promise<HumanContent | null> {
    const randomEndpoint = this.sources.hackernews[Math.floor(Math.random() * this.sources.hackernews.length)];
    
    // Get list of story IDs
    const storiesResponse = await axios.get(randomEndpoint, {
      timeout: 10000
    });
    
    if (!storiesResponse.data || storiesResponse.data.length === 0) return null;
    
    // Get a random story from the first 30 stories
    const storyIds = storiesResponse.data.slice(0, 30);
    const randomStoryId = storyIds[Math.floor(Math.random() * storyIds.length)];
    
    // Get story details
    const storyResponse = await axios.get(`https://hacker-news.firebaseio.com/v0/item/${randomStoryId}.json`, {
      timeout: 10000
    });
    
    const story = storyResponse.data;
    if (!story || !story.text) return null;
    
    // Extract text content
    const textDoc = cheerio.load(story.text);
    const textContent = textDoc('*').text();
    
    const paragraphs = this.extractParagraphs(textContent);
    const validParagraphs = paragraphs.filter(p => this.meetsConstraints(p));
    
    if (validParagraphs.length === 0) return null;
    
    const selectedParagraph = validParagraphs[Math.floor(Math.random() * validParagraphs.length)];
    
    return {
      text: this.cleanText(selectedParagraph),
      source: `Hacker News - ${story.title}`,
      type: 'hackernews',
      url: `https://news.ycombinator.com/item?id=${randomStoryId}`,
      title: story.title
    };
  }

  private async fetchFromGutenberg(): Promise<HumanContent | null> {
    // For Project Gutenberg, we'll use a simple approach with some classic works
    // In a real implementation, you might want to use their API or RSS feeds
    // For now, we'll return null and let it fall back to other sources
    // This is because Project Gutenberg's search doesn't provide easy text extraction
    // In a production environment, you'd want to implement proper text extraction
    
    console.log('Project Gutenberg source not yet fully implemented, falling back to other sources');
    return null;
  }

  private async fetchFromArxiv(): Promise<HumanContent | null> {
    return this.fetchWithRetry(async () => {
      const randomUrl = this.sources.arxiv[Math.floor(Math.random() * this.sources.arxiv.length)];
      
      const response = await axios.get(randomUrl, {
        timeout: 15000
      });
      
      return this.processArxivResponse(response);
    }, 'arxiv');
  }

  private async processArxivResponse(response: any): Promise<HumanContent | null> {
    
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
    return this.fetchWithRetry(async () => {
      const randomSubreddit = this.sources.reddit[Math.floor(Math.random() * this.sources.reddit.length)];
      
      const response = await axios.get(randomSubreddit, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 15000
      });
      
      return this.processRedditResponse(response);
    }, 'reddit');
  }

  private async processRedditResponse(response: any): Promise<HumanContent | null> {
    
    if (!response.data?.data?.children) return null;
    
    const posts = response.data.data.children;
    const validPosts = posts.filter((post: any) => {
      const selftext = post.data.selftext;
      return selftext && selftext.length > 100 && selftext.length < 2000;
    });
    
    if (validPosts.length === 0) return null;
    
    // Try multiple posts until we find one with valid paragraphs
    const maxPostAttempts = Math.min(3, validPosts.length);
    const triedIndices = new Set<number>();
    
    for (let attempt = 0; attempt < maxPostAttempts; attempt++) {
      let randomIndex: number;
      do {
        randomIndex = Math.floor(Math.random() * validPosts.length);
      } while (triedIndices.has(randomIndex));
      
      triedIndices.add(randomIndex);
      
      const post = validPosts[randomIndex];
      const title = post.data.title;
      const selftext = post.data.selftext;
      
      const paragraphs = this.extractParagraphs(selftext);
      const validParagraphs = paragraphs.filter(p => this.meetsConstraints(p));
      
      if (validParagraphs.length > 0) {
        const selectedParagraph = validParagraphs[Math.floor(Math.random() * validParagraphs.length)];
        
        return {
          text: this.cleanText(selectedParagraph),
          source: `Reddit - ${title}`,
          type: 'reddit',
          title
        };
      }
    }
    
    return null; // No valid content found after trying multiple posts
  }

  private extractParagraphs(text: string): string[] {
    // Split by double newlines, periods followed by spaces, or sentence boundaries
    const paragraphs = text.split(/\n\s*\n|\. {2,}|\.\s*\n/)
      .map(p => p.trim())
      .filter(p => {
        // More stringent filtering for paragraph quality
        return p.length > 50 &&
               p.length < 1000 && // Not too long
               p.split(/\s+/).length >= 8 && // At least 8 words
               /[.!?]$/.test(p) && // Ends with proper punctuation
               !/^(The post|This article|Originally published|Continue reading|Source:|Image:|Photo:)/i.test(p) && // Not metadata
               !/^(Tags?:|Categories?:|Filed under|Related:|See also:)/i.test(p) && // Not categorization text
               this.isValidContent(p); // Use our general content validation
      });
    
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
    
    // Remove common truncation indicators
    text = text.replace(/continue\s+reading(\s+on\s+\w+)?\s*»?/gi, '');
    text = text.replace(/read\s+more/gi, '');
    text = text.replace(/see\s+more/gi, '');
    text = text.replace(/learn\s+more/gi, '');
    text = text.replace(/keep\s+reading/gi, '');
    text = text.replace(/click\s+here\s+to\s+read\s+more/gi, '');
    text = text.replace(/read\s+the\s+full\s+(story|article)/gi, '');
    text = text.replace(/view\s+original/gi, '');
    text = text.replace(/originally\s+published\s+at/gi, '');
    text = text.replace(/full\s+article\s+at/gi, '');
    
    // Remove ellipsis and truncation indicators
    text = text.replace(/\.\.\./g, '');
    text = text.replace(/…/g, '');
    text = text.replace(/\[…\]/g, '');
    text = text.replace(/\(cont\.\)/gi, '');
    text = text.replace(/\(continued\)/gi, '');
    text = text.replace(/»\s*$/g, ''); // Remove trailing » character
    
    // Remove Reddit-specific formatting
    text = text.replace(/\[removed\]/gi, '');
    text = text.replace(/\[deleted\]/gi, '');
    text = text.replace(/EDIT:/gi, '');
    text = text.replace(/UPDATE:/gi, '');
    text = text.replace(/TL;DR:/gi, '');
    text = text.replace(/http[s]?:\/\/[^\s]+/gi, '');
    text = text.replace(/r\/\w+/gi, '');
    text = text.replace(/u\/\w+/gi, '');
    
    // Remove Hacker News specific formatting
    text = text.replace(/\[flagged\]/gi, '');
    text = text.replace(/\[dead\]/gi, '');
    
    // Clean up any double spaces created by removals
    text = text.replace(/\s+/g, ' ').trim();
    
    return text;
  }

  private isValidContent(text: string): boolean {
    // Check for common truncation indicators that might appear in any source
    const truncationIndicators = [
      'continue reading',
      'read more',
      'click here to read',
      'read the full story',
      'see more',
      'learn more',
      'keep reading',
      'view original',
      'full article'
    ];
    
    const lowerText = text.toLowerCase();
    for (const indicator of truncationIndicators) {
      if (lowerText.includes(indicator)) {
        console.log(`🚫 Rejected content containing "${indicator}": "${text.substring(0, 100)}..."`);
        return false;
      }
    }
    
    // Check for ending with common truncation characters
    const trimmedText = text.trim();
    if (trimmedText.endsWith('»') || trimmedText.endsWith('...') || trimmedText.endsWith('…')) {
      console.log(`🚫 Rejected content with truncation ending: "${text.substring(0, 100)}..."`);
      return false;
    }
    
    return true;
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
   * Retry wrapper with exponential backoff for DNS and network issues
   */
  private async fetchWithRetry<T>(
    fetchFn: () => Promise<T>,
    sourceName: string,
    maxRetries: number = 3
  ): Promise<T | null> {
    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔄 Attempting to fetch from ${sourceName} (attempt ${attempt}/${maxRetries})`);
        const result = await fetchFn();
        console.log(`✅ Successfully fetched from ${sourceName} on attempt ${attempt}`);
        return result;
      } catch (error) {
        lastError = error as Error;
        const errorMessage = lastError.message;
        
        // Check if it's a DNS resolution error
        const isDnsError = errorMessage.includes('getaddrinfo') ||
                          errorMessage.includes('EAI_AGAIN') ||
                          errorMessage.includes('ENOTFOUND') ||
                          errorMessage.includes('ECONNREFUSED') ||
                          errorMessage.includes('timeout');
        
        console.warn(`❌ Error fetching from ${sourceName} (attempt ${attempt}): ${errorMessage}`);
        
        if (attempt < maxRetries && isDnsError) {
          // Exponential backoff: 2s, 4s, 8s
          const delay = Math.pow(2, attempt) * 1000;
          console.log(`⏳ Waiting ${delay}ms before retry...`);
          await this.sleep(delay);
        } else if (attempt === maxRetries) {
          console.error(`💥 All ${maxRetries} attempts failed for ${sourceName}. Last error: ${errorMessage}`);
        }
      }
    }
    
    return null;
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
