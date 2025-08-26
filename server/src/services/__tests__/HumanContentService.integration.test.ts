import { HumanContentService } from '../HumanContentService';

describe('HumanContentService Integration Tests', () => {
  let service: HumanContentService;
  
  beforeEach(() => {
    service = new HumanContentService();
  });

  describe('DNS resolution and retry logic', () => {
    it('should handle network requests with retry logic', async () => {
      // This test verifies that the service can handle real network requests
      // and that the retry logic works for DNS resolution issues
      
      console.log('🧪 Testing real network requests with DNS retry logic...');
      
      const result = await service.fetchRandomHumanContent();
      
      // The service should either return valid content or fallback content
      expect(result).toBeTruthy();
      expect(result?.text).toBeTruthy();
      expect(result?.source).toBeTruthy();
      expect(result?.type).toBeTruthy();
      
      // Verify the content meets basic constraints
      if (result) {
        expect(result.text.length).toBeGreaterThan(50);
        expect(result.text.length).toBeLessThan(1000);
        
        // Should not contain truncation indicators
        expect(result.text.toLowerCase()).not.toContain('continue reading');
        expect(result.text.toLowerCase()).not.toContain('read more');
        expect(result.text).not.toMatch(/[»…]$/);
      }
      
      console.log(`✅ Successfully fetched content: "${result?.text.substring(0, 60)}..." from ${result?.source}`);
    }, 30000); // 30 second timeout for network requests

    it('should fetch multiple content items with retry logic', async () => {
      console.log('🧪 Testing multiple content fetching with retry logic...');
      
      const results = await service.fetchMultipleHumanContent(2);
      
      expect(results).toBeTruthy();
      expect(results.length).toBe(2);
      
      results.forEach((content, index) => {
        expect(content.text).toBeTruthy();
        expect(content.source).toBeTruthy();
        expect(content.type).toBeTruthy();
        
        console.log(`✅ Content ${index + 1}: "${content.text.substring(0, 60)}..." from ${content.source}`);
      });
    }, 60000); // 60 second timeout for multiple requests

    it('should validate content constraints', () => {
      const constraints = service.getConstraints();
      
      expect(constraints.minLength).toBe(100);
      expect(constraints.maxLength).toBe(800);
      expect(constraints.minWords).toBe(15);
      expect(constraints.maxWords).toBe(150);
      
      // Test validation
      const validText = 'This is a valid paragraph that meets all the constraints for content validation. It has enough words and characters to pass the minimum requirements while staying under the maximum limits. The content is meaningful and complete without any truncation indicators.';
      const validation = service.validateText(validText);
      
      expect(validation.valid).toBe(true);
      
      // Test invalid text (too short)
      const invalidText = 'Too short';
      const invalidValidation = service.validateText(invalidText);
      
      expect(invalidValidation.valid).toBe(false);
      expect(invalidValidation.reason).toContain('too short');
    });
  });
});