/**
 * AI Service
 * Handles all AI-related operations using OpenAI API
 */

const OpenAI = require('openai');
const winston = require('winston');

// Configure logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/ai-service.log' })
  ]
});

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'your-openai-api-key'
});

class AIService {
  /**
   * Analyze password strength and provide suggestions
   * @param {string} password - Password to analyze
   * @returns {Promise<Object>} Password analysis result
   */
  static async analyzePasswordStrength(password) {
    try {
      const prompt = `
        Analyze the following password and provide a detailed strength assessment:
        Password: "${password}"
        
        Please provide:
        1. Strength score (0-100)
        2. Strength level (weak/medium/strong/very strong)
        3. Specific weaknesses found
        4. Improvement suggestions
        5. Security recommendations
        
        Format the response as JSON with these exact keys:
        {
          "score": number,
          "level": string,
          "weaknesses": array of strings,
          "suggestions": array of strings,
          "recommendations": array of strings
        }
      `;

      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 500,
        temperature: 0.3
      });

      const analysis = JSON.parse(response.choices[0].message.content);
      
      // Fallback analysis if AI fails
      if (!analysis.score) {
        return this.fallbackPasswordAnalysis(password);
      }

      return analysis;
    } catch (error) {
      logger.error('Password analysis failed:', error);
      return this.fallbackPasswordAnalysis(password);
    }
  }

  /**
   * Generate product description using AI
   * @param {Object} productData - Product information
   * @returns {Promise<string>} Generated description
   */
  static async generateProductDescription(productData) {
    try {
      const { name, category, riskLevel, expectedReturn, minimumInvestment } = productData;
      
      const prompt = `
        Generate a compelling and informative product description for an investment product with the following details:
        - Name: ${name}
        - Category: ${category}
        - Risk Level: ${riskLevel}
        - Expected Return: ${expectedReturn}%
        - Minimum Investment: $${minimumInvestment}
        
        The description should be:
        - Professional and trustworthy
        - 2-3 paragraphs long
        - Include key benefits and features
        - Mention risk factors appropriately
        - Suitable for retail investors
        - Clear and easy to understand
        
        Do not include any disclaimers or legal text.
      `;

      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 300,
        temperature: 0.7
      });

      return response.choices[0].message.content.trim();
    } catch (error) {
      logger.error('Product description generation failed:', error);
      return this.generateFallbackDescription(productData);
    }
  }

  /**
   * Generate product recommendations based on user profile
   * @param {Object} userProfile - User profile data
   * @param {Array} availableProducts - Available products
   * @returns {Promise<Array>} Recommended products
   */
  static async generateProductRecommendations(userProfile, availableProducts) {
    try {
      const { riskAppetite, totalInvested, investmentHistory } = userProfile;
      
      const prompt = `
        Based on the following user profile, recommend the top 3 investment products from the available list:
        
        User Profile:
        - Risk Appetite: ${riskAppetite}
        - Total Invested: $${totalInvested}
        - Investment History: ${JSON.stringify(investmentHistory)}
        
        Available Products:
        ${JSON.stringify(availableProducts, null, 2)}
        
        Please provide recommendations with:
        1. Product ID
        2. Reason for recommendation
        3. Risk assessment
        4. Expected benefits
        
        Format as JSON array with objects containing: productId, reason, riskAssessment, benefits
      `;

      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 600,
        temperature: 0.5
      });

      const recommendations = JSON.parse(response.choices[0].message.content);
      return Array.isArray(recommendations) ? recommendations : [];
    } catch (error) {
      logger.error('Product recommendations generation failed:', error);
      return this.generateFallbackRecommendations(userProfile, availableProducts);
    }
  }

  /**
   * Generate portfolio insights and analysis
   * @param {Object} portfolioData - Portfolio data
   * @returns {Promise<Object>} Portfolio insights
   */
  static async generatePortfolioInsights(portfolioData) {
    try {
      const { totalInvested, currentValue, investments, riskAppetite } = portfolioData;
      
      const prompt = `
        Analyze the following investment portfolio and provide insights:
        
        Portfolio Data:
        - Total Invested: $${totalInvested}
        - Current Value: $${currentValue}
        - Risk Appetite: ${riskAppetite}
        - Investments: ${JSON.stringify(investments, null, 2)}
        
        Provide analysis including:
        1. Overall performance assessment
        2. Risk analysis
        3. Diversification assessment
        4. Recommendations for improvement
        5. Market outlook considerations
        
        Format as JSON with keys: performance, riskAnalysis, diversification, recommendations, marketOutlook
      `;

      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 800,
        temperature: 0.4
      });

      const insights = JSON.parse(response.choices[0].message.content);
      return insights;
    } catch (error) {
      logger.error('Portfolio insights generation failed:', error);
      return this.generateFallbackInsights(portfolioData);
    }
  }

  /**
   * Generate error summary from transaction logs
   * @param {Array} errorLogs - Error logs
   * @returns {Promise<Object>} Error summary
   */
  static async generateErrorSummary(errorLogs) {
    try {
      const prompt = `
        Analyze the following error logs and provide a comprehensive summary:
        
        Error Logs:
        ${JSON.stringify(errorLogs, null, 2)}
        
        Provide:
        1. Most common error types
        2. Error frequency analysis
        3. Root cause analysis
        4. Recommended fixes
        5. Prevention strategies
        
        Format as JSON with keys: commonErrors, frequency, rootCauses, fixes, prevention
      `;

      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 600,
        temperature: 0.3
      });

      const summary = JSON.parse(response.choices[0].message.content);
      return summary;
    } catch (error) {
      logger.error('Error summary generation failed:', error);
      return this.generateFallbackErrorSummary(errorLogs);
    }
  }

  // Fallback methods when AI service fails
  static fallbackPasswordAnalysis(password) {
    let score = 0;
    const weaknesses = [];
    const suggestions = [];

    if (password.length < 8) {
      score += 10;
      weaknesses.push('Too short');
      suggestions.push('Use at least 8 characters');
    } else if (password.length >= 12) {
      score += 20;
    }

    if (!/[A-Z]/.test(password)) {
      score += 10;
      weaknesses.push('No uppercase letters');
      suggestions.push('Include uppercase letters');
    } else {
      score += 15;
    }

    if (!/[a-z]/.test(password)) {
      score += 10;
      weaknesses.push('No lowercase letters');
      suggestions.push('Include lowercase letters');
    } else {
      score += 15;
    }

    if (!/[0-9]/.test(password)) {
      score += 10;
      weaknesses.push('No numbers');
      suggestions.push('Include numbers');
    } else {
      score += 15;
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
      score += 10;
      weaknesses.push('No special characters');
      suggestions.push('Include special characters');
    } else {
      score += 15;
    }

    let level = 'weak';
    if (score >= 80) level = 'very strong';
    else if (score >= 60) level = 'strong';
    else if (score >= 40) level = 'medium';

    return {
      score,
      level,
      weaknesses,
      suggestions,
      recommendations: ['Use a password manager', 'Enable two-factor authentication']
    };
  }

  static generateFallbackDescription(productData) {
    const { name, category, riskLevel, expectedReturn } = productData;
    return `The ${name} is a ${category} investment product designed for ${riskLevel} risk tolerance investors. With an expected annual return of ${expectedReturn}%, this product offers a balanced approach to wealth building. It provides diversification benefits and is suitable for both novice and experienced investors looking to grow their portfolio over the long term.`;
  }

  static generateFallbackRecommendations(userProfile, availableProducts) {
    const { riskAppetite } = userProfile;
    return availableProducts
      .filter(product => {
        if (riskAppetite === 'conservative') return product.risk_level === 'low';
        if (riskAppetite === 'aggressive') return product.risk_level === 'high';
        return product.risk_level === 'medium';
      })
      .slice(0, 3)
      .map(product => ({
        productId: product.id,
        reason: `Matches your ${riskAppetite} risk appetite`,
        riskAssessment: product.risk_level,
        benefits: `Expected return of ${product.expected_return}%`
      }));
  }

  static generateFallbackInsights(portfolioData) {
    const { totalInvested, currentValue } = portfolioData;
    const returnPercentage = ((currentValue - totalInvested) / totalInvested) * 100;
    
    return {
      performance: {
        totalReturn: currentValue - totalInvested,
        returnPercentage: returnPercentage.toFixed(2),
        status: returnPercentage > 0 ? 'positive' : 'negative'
      },
      riskAnalysis: 'Portfolio risk assessment based on current holdings',
      diversification: 'Consider diversifying across different asset classes',
      recommendations: ['Review asset allocation', 'Consider rebalancing'],
      marketOutlook: 'Market conditions may affect portfolio performance'
    };
  }

  static generateFallbackErrorSummary(errorLogs) {
    const errorCounts = {};
    errorLogs.forEach(log => {
      errorCounts[log.status_code] = (errorCounts[log.status_code] || 0) + 1;
    });

    return {
      commonErrors: Object.keys(errorCounts).slice(0, 3),
      frequency: errorCounts,
      rootCauses: ['System overload', 'Invalid input', 'Authentication issues'],
      fixes: ['Implement rate limiting', 'Add input validation', 'Improve error handling'],
      prevention: ['Monitor system performance', 'Regular testing', 'User education']
    };
  }
}

module.exports = AIService;
