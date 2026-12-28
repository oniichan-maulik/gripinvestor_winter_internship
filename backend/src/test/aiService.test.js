/**
 * AI Service Fallback Tests
 * The other suites mock this service; these cover it without an API key
 */

const AIService = jest.requireActual('../services/aiService');

describe('AI service fallbacks', () => {
  it('should score a strong password above a weak one', () => {
    expect(AIService.analyzePasswordStrength('abc').score)
      .toBeLessThan(AIService.analyzePasswordStrength('LongPassword123!').score);
    expect(AIService.analyzePasswordStrength('LongPassword123!').level).toBe('very strong');
  });

  it('should handle an empty portfolio', () => {
    const { performance } = AIService.generateFallbackInsights({ totalInvested: 0, currentValue: 0 });
    expect(performance.returnPercentage).toBe('0.00');
  });
});
