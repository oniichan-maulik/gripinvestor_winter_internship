# Mini Investment Platform API Documentation

## Overview

The Mini Investment Platform API provides comprehensive endpoints for user authentication, product management, investment operations, and system monitoring. All endpoints return JSON responses and use standard HTTP status codes.

## Base URL

```
http://localhost:3001/api
```

## Authentication

Most endpoints require authentication using JWT tokens. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Response Format

All API responses follow this format:

```json
{
  "success": true|false,
  "message": "Response message",
  "data": {}, // Response data (if any)
  "errors": [] // Validation errors (if any)
}
```

## Error Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 422 | Validation Error |
| 429 | Too Many Requests |
| 500 | Internal Server Error |

---

## Authentication Endpoints

### Register User

**POST** `/auth/register`

Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890",
  "dateOfBirth": "1990-01-01",
  "riskAppetite": "moderate"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully. Please check your email for verification.",
  "data": {
    "id": 1,
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "isVerified": false
  }
}
```

### Login User

**POST** `/auth/login`

Authenticate user and return JWT token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "isAdmin": false,
      "riskAppetite": "moderate"
    }
  }
}
```

### Get User Profile

**GET** `/auth/profile`

Get current user's profile information.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "phone": "+1234567890",
    "dateOfBirth": "1990-01-01",
    "riskAppetite": "moderate",
    "isAdmin": false,
    "isVerified": true,
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Update User Profile

**PUT** `/auth/profile`

Update user profile information.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "firstName": "Jane",
  "lastName": "Smith",
  "phone": "+1987654321",
  "riskAppetite": "aggressive"
}
```

### Change Password

**PUT** `/auth/change-password`

Change user password.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "currentPassword": "OldPassword123!",
  "newPassword": "NewPassword123!"
}
```

### Analyze Password Strength

**POST** `/auth/analyze-password-strength`

Analyze password strength using AI.

**Request Body:**
```json
{
  "password": "MyPassword123!"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "score": 85,
    "level": "strong",
    "weaknesses": [],
    "suggestions": ["Consider using a longer password"],
    "recommendations": ["Use a password manager", "Enable two-factor authentication"]
  }
}
```

### Request Password Reset

**POST** `/auth/request-password-reset`

Request password reset email.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

### Reset Password

**POST** `/auth/reset-password/:token`

Reset password using reset token.

**Request Body:**
```json
{
  "newPassword": "NewPassword123!"
}
```

### Verify Email

**GET** `/auth/verify-email/:token`

Verify user email address.

---

## Product Endpoints

### Get All Products

**GET** `/products`

Get list of investment products with filtering and pagination.

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 20)
- `category` (string): Filter by category
- `riskLevel` (string): Filter by risk level
- `minPrice` (number): Minimum price filter
- `maxPrice` (number): Maximum price filter
- `search` (string): Search term
- `sortBy` (string): Sort field (default: created_at)
- `sortOrder` (string): Sort order (ASC/DESC, default: DESC)

**Response:**
```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": 1,
        "name": "Tech Growth Fund",
        "description": "A diversified fund focusing on technology companies...",
        "category": "mutual_funds",
        "risk_level": "high",
        "expected_return": 12.5,
        "minimum_investment": 1000,
        "maximum_investment": 100000,
        "current_price": 150.00,
        "currency": "USD",
        "is_active": true,
        "total_investments": 25,
        "total_invested": 125000
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 50,
      "totalPages": 3,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

### Get Product by ID

**GET** `/products/:id`

Get detailed information about a specific product.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Tech Growth Fund",
    "description": "A diversified fund focusing on technology companies...",
    "category": "mutual_funds",
    "risk_level": "high",
    "expected_return": 12.5,
    "minimum_investment": 1000,
    "maximum_investment": 100000,
    "current_price": 150.00,
    "currency": "USD",
    "is_active": true,
    "created_by_name": "Admin",
    "created_by_last_name": "User",
    "stats": {
      "total_investments": 25,
      "unique_investors": 20,
      "total_invested": 125000,
      "average_investment": 5000,
      "min_investment": 1000,
      "max_investment": 50000,
      "current_total_value": 131250,
      "avg_return_percentage": 5.0
    },
    "performance": [
      {
        "date": "2024-01-01",
        "daily_investments": 5,
        "daily_invested": 25000,
        "avg_daily_investment": 5000
      }
    ]
  }
}
```

### Get Product Categories

**GET** `/products/categories`

Get list of all product categories with counts.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "category": "stocks",
      "product_count": 15,
      "total_invested": 500000
    },
    {
      "category": "bonds",
      "product_count": 8,
      "total_invested": 200000
    }
  ]
}
```

### Get Risk Levels

**GET** `/products/risk-levels`

Get list of all risk levels with statistics.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "risk_level": "low",
      "product_count": 10,
      "avg_expected_return": 4.2
    },
    {
      "risk_level": "medium",
      "product_count": 15,
      "avg_expected_return": 7.8
    },
    {
      "risk_level": "high",
      "product_count": 8,
      "avg_expected_return": 12.5
    }
  ]
}
```

### Get Popular Products

**GET** `/products/popular`

Get most popular products by investment volume.

**Query Parameters:**
- `limit` (number): Number of products to return (default: 10)

### Get AI Recommendations

**GET** `/products/recommendations/ai`

Get AI-powered product recommendations for the authenticated user.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `limit` (number): Number of recommendations (default: 5)

**Response:**
```json
{
  "success": true,
  "data": {
    "recommendations": [
      {
        "productId": 1,
        "reason": "Matches your moderate risk appetite",
        "riskAssessment": "medium",
        "benefits": "Expected return of 8.5%"
      }
    ],
    "userProfile": {
      "riskAppetite": "moderate",
      "totalInvested": 10000,
      "investmentHistory": []
    },
    "totalAvailable": 25
  }
}
```

### Create Product (Admin Only)

**POST** `/products`

Create a new investment product.

**Headers:** `Authorization: Bearer <admin-token>`

**Request Body:**
```json
{
  "name": "New Investment Product",
  "description": "Product description (optional - will be AI generated if not provided)",
  "category": "stocks",
  "riskLevel": "medium",
  "expectedReturn": 8.5,
  "minimumInvestment": 1000,
  "maximumInvestment": 100000,
  "currentPrice": 50.00,
  "currency": "USD"
}
```

### Update Product (Admin Only)

**PUT** `/products/:id`

Update an existing product.

**Headers:** `Authorization: Bearer <admin-token>`

**Request Body:** (Same as create, all fields optional)

### Delete Product (Admin Only)

**DELETE** `/products/:id`

Delete a product (soft delete).

**Headers:** `Authorization: Bearer <admin-token>`

### Generate Product Description (Admin Only)

**POST** `/products/generate-description`

Generate AI-powered product description.

**Headers:** `Authorization: Bearer <admin-token>`

**Request Body:**
```json
{
  "name": "Product Name",
  "category": "stocks",
  "riskLevel": "medium",
  "expectedReturn": 8.5,
  "minimumInvestment": 1000
}
```

---

## Investment Endpoints

### Get User Investments

**GET** `/investments`

Get user's investment portfolio.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 20)
- `status` (string): Filter by status (active/sold/pending)
- `productId` (number): Filter by product ID
- `sortBy` (string): Sort field (default: investment_date)
- `sortOrder` (string): Sort order (ASC/DESC, default: DESC)

**Response:**
```json
{
  "success": true,
  "data": {
    "investments": [
      {
        "id": 1,
        "user_id": 1,
        "product_id": 1,
        "amount": 5000,
        "units": 33.33,
        "purchase_price": 150.00,
        "current_value": 5250.00,
        "status": "active",
        "investment_date": "2024-01-01T00:00:00.000Z",
        "product_name": "Tech Growth Fund",
        "product_category": "mutual_funds",
        "product_risk_level": "high",
        "product_expected_return": 12.5,
        "current_product_price": 157.50,
        "gain_loss": 250.00,
        "gain_loss_percentage": 5.0
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 5,
      "totalPages": 1,
      "hasNext": false,
      "hasPrev": false
    }
  }
}
```

### Get Investment by ID

**GET** `/investments/:id`

Get detailed information about a specific investment.

**Headers:** `Authorization: Bearer <token>`

### Create Investment

**POST** `/investments`

Create a new investment.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "productId": 1,
  "amount": 5000
}
```

**Response:**
```json
{
  "success": true,
  "message": "Investment created successfully",
  "data": {
    "id": 1,
    "user_id": 1,
    "product_id": 1,
    "amount": 5000,
    "units": 33.33,
    "purchase_price": 150.00,
    "current_value": 5000.00,
    "status": "active",
    "investment_date": "2024-01-01T00:00:00.000Z"
  }
}
```

### Get Portfolio Summary

**GET** `/investments/portfolio/summary`

Get comprehensive portfolio summary.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "total_investments": 5,
      "total_invested": 25000,
      "current_value": 26250,
      "total_gain_loss": 1250,
      "overall_return_percentage": 5.0,
      "avg_return_percentage": 5.0,
      "first_investment_date": "2024-01-01T00:00:00.000Z",
      "last_investment_date": "2024-01-15T00:00:00.000Z"
    },
    "breakdown": {
      "byCategory": [
        {
          "category": "stocks",
          "investment_count": 2,
          "total_invested": 10000,
          "current_value": 10500,
          "gain_loss": 500,
          "avg_expected_return": 8.5
        }
      ],
      "byRiskLevel": [
        {
          "risk_level": "medium",
          "investment_count": 3,
          "total_invested": 15000,
          "current_value": 15750,
          "gain_loss": 750,
          "avg_expected_return": 7.8
        }
      ]
    },
    "performance": [
      {
        "date": "2024-01-01",
        "daily_investments": 1,
        "daily_invested": 5000,
        "daily_current_value": 5000
      }
    ]
  }
}
```

### Get Portfolio Insights

**GET** `/investments/portfolio/insights`

Get AI-powered portfolio insights and analysis.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "insights": {
      "performance": {
        "totalReturn": 1250,
        "returnPercentage": 5.0,
        "status": "positive"
      },
      "riskAnalysis": "Your portfolio is well diversified across different asset classes",
      "diversification": "Good mix of stocks, bonds, and mutual funds",
      "recommendations": [
        "Consider adding more international exposure",
        "Rebalance your portfolio quarterly"
      ],
      "marketOutlook": "Market conditions are favorable for continued growth"
    },
    "portfolioData": {
      "summary": { /* portfolio summary data */ },
      "breakdown": { /* breakdown data */ }
    }
  }
}
```

### Get Investment History

**GET** `/investments/history`

Get user's investment history.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `limit` (number): Number of records (default: 50)

### Get Portfolio Snapshots

**GET** `/investments/snapshots`

Get historical portfolio snapshots.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `days` (number): Number of days to look back (default: 30)

### Validate Investment

**GET** `/investments/validate`

Validate investment parameters before creating.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `productId` (number): Product ID
- `amount` (number): Investment amount

**Response:**
```json
{
  "success": true,
  "data": {
    "valid": true,
    "product": { /* product details */ },
    "totalInvested": 0,
    "remainingLimit": 100000
  }
}
```

### Sell Investment

**POST** `/investments/:id/sell`

Sell an investment.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "sellPrice": 160.00
}
```

### Get Product Investment Stats (Admin Only)

**GET** `/investments/product/:productId/stats`

Get investment statistics for a specific product.

**Headers:** `Authorization: Bearer <admin-token>`

### Update Investment Values (Admin Only)

**PUT** `/investments/update-values`

Update current values for all investments in a product.

**Headers:** `Authorization: Bearer <admin-token>`

**Request Body:**
```json
{
  "productId": 1,
  "newPrice": 160.00
}
```

---

## Log Endpoints

### Get Transaction Logs

**GET** `/logs/transactions`

Get API transaction logs with filtering.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 50)
- `userId` (number): Filter by user ID
- `email` (string): Filter by email
- `method` (string): Filter by HTTP method
- `statusCode` (number): Filter by status code
- `startDate` (string): Start date filter (ISO 8601)
- `endDate` (string): End date filter (ISO 8601)
- `sortBy` (string): Sort field (default: created_at)
- `sortOrder` (string): Sort order (ASC/DESC, default: DESC)

**Response:**
```json
{
  "success": true,
  "data": {
    "logs": [
      {
        "id": 1,
        "user_id": 1,
        "email": "user@example.com",
        "method": "GET",
        "endpoint": "/api/products",
        "status_code": 200,
        "request_body": null,
        "response_body": "{...}",
        "response_time_ms": 150,
        "ip_address": "192.168.1.100",
        "user_agent": "Mozilla/5.0...",
        "error_message": null,
        "created_at": "2024-01-01T00:00:00.000Z"
      }
    ],
    "pagination": { /* pagination info */ }
  }
}
```

### Get Error Logs

**GET** `/logs/errors`

Get error logs with filtering.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:** (Same as transaction logs)

### Get Error Summary

**GET** `/logs/errors/summary`

Get AI-powered error analysis and summary.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `days` (number): Number of days to analyze (default: 7)
- `statusCode` (number): Filter by status code

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "commonErrors": ["404 Not Found", "500 Internal Server Error"],
      "frequency": { "404": 10, "500": 5 },
      "rootCauses": ["Invalid endpoints", "Database connection issues"],
      "fixes": ["Update API documentation", "Improve error handling"],
      "prevention": ["Add input validation", "Monitor system health"]
    },
    "frequencyStats": [
      {
        "status_code": 404,
        "count": 10,
        "unique_endpoints": 5,
        "avg_response_time": 50
      }
    ],
    "totalErrors": 15,
    "period": "7 days"
  }
}
```

### Get API Statistics

**GET** `/logs/api-stats`

Get API usage statistics and analytics.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `days` (number): Number of days to analyze (default: 7)

**Response:**
```json
{
  "success": true,
  "data": {
    "endpointStats": [
      {
        "endpoint": "GET /api/products",
        "request_count": 100,
        "avg_response_time": 150,
        "error_count": 5,
        "unique_users": 25
      }
    ],
    "methodStats": [
      {
        "method": "GET",
        "request_count": 200,
        "avg_response_time": 120,
        "error_count": 10
      }
    ],
    "statusStats": [
      {
        "status_code": 200,
        "count": 180,
        "percentage": 90.0
      }
    ],
    "dailyUsage": [
      {
        "date": "2024-01-01",
        "request_count": 50,
        "unique_users": 10,
        "avg_response_time": 140
      }
    ],
    "period": "7 days"
  }
}
```

### Get User Activity

**GET** `/logs/user-activity`

Get current user's activity logs.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 50)
- `startDate` (string): Start date filter
- `endDate` (string): End date filter

### Get System Health

**GET** `/logs/system-health`

Get system health metrics and performance data.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `hours` (number): Number of hours to analyze (default: 24)

**Response:**
```json
{
  "success": true,
  "data": {
    "errorRate": {
      "error_count": 5,
      "total_requests": 1000,
      "error_rate": 0.5
    },
    "responseTime": {
      "avg_response_time": 150,
      "max_response_time": 2000,
      "min_response_time": 50
    },
    "topErrors": [
      {
        "endpoint": "GET /api/products/999",
        "error_count": 3,
        "status_code": 404
      }
    ],
    "period": "24 hours"
  }
}
```

---

## Health Check

### System Health

**GET** `/health`

Get system health status.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 3600,
  "environment": "development",
  "version": "1.0.0",
  "database": {
    "status": "healthy",
    "database": "connected"
  }
}
```

---

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **General endpoints**: 100 requests per 15 minutes per IP
- **Authentication endpoints**: 5 requests per 15 minutes per IP
- **Admin endpoints**: 200 requests per 15 minutes per IP

Rate limit headers are included in responses:
- `X-RateLimit-Limit`: Request limit
- `X-RateLimit-Remaining`: Remaining requests
- `X-RateLimit-Reset`: Reset timestamp

---

## Webhooks

Currently, the API does not support webhooks, but this feature is planned for future releases.

---

## SDKs and Libraries

Official SDKs are not yet available, but the API is designed to be easily consumed by any HTTP client. Example implementations:

### JavaScript/Node.js
```javascript
const axios = require('axios');

const api = axios.create({
  baseURL: 'http://localhost:3001/api',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// Get products
const products = await api.get('/products');
```

### Python
```python
import requests

headers = {'Authorization': f'Bearer {token}'}
response = requests.get('http://localhost:3001/api/products', headers=headers)
products = response.json()
```

### cURL
```bash
curl -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     http://localhost:3001/api/products
```

---

## Support

For API support and questions:
- Check the [README.md](README.md) for setup instructions
- Review the test files for usage examples
- Create an issue in the repository for bugs or feature requests

---

**API Version**: 1.0.0  
**Last Updated**: January 2024
