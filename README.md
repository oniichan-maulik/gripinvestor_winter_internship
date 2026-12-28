# Mini Investment Platform

A full-stack investment platform, built as a personal project. This platform provides users with the ability to discover, invest in, and manage various investment products with AI-powered insights and recommendations.

## 📸 Screenshots

| Dashboard | Investments |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Investments](docs/screenshots/investments.png) |
| **Products** | **Manage products (admin)** |
| ![Products](docs/screenshots/products.png) | ![Manage products](docs/screenshots/admin-products.png) |
| **Transaction logs** | **Profile** |
| ![Transaction logs](docs/screenshots/transaction-logs.png) | ![Profile](docs/screenshots/profile.png) |

## 🚀 Features

### Backend Features
- **Authentication System**: JWT-based authentication with email verification, password reset, and password strength analysis
- **Product Management**: CRUD operations for investment products with AI-generated descriptions and recommendations
- **Investment System**: Portfolio management with real-time tracking, performance analytics, and AI insights
- **Transaction Logging**: Comprehensive API call logging with AI-powered error analysis and summaries
- **Admin Panel**: Administrative controls for product and user management
- **Database**: MySQL with optimized schemas and seed data

### Frontend Features
- **Modern UI**: Built with Next.js 16, React 18, and TailwindCSS
- **Authentication Pages**: Login, signup, and password management with password strength meter
- **Dashboard**: Portfolio overview with charts, AI insights, and performance tracking
- **Product Discovery**: Advanced filtering, search, and AI-powered recommendations
- **Investment Management**: Portfolio views, investment forms, and performance analytics
- **Transaction Logs**: Comprehensive logging interface with AI error summarization
- **Responsive Design**: Mobile-first design with dark/light mode support

### AI Integration
- **Product Descriptions**: AI-generated product descriptions for better user understanding
- **Investment Recommendations**: Personalized product recommendations based on user profile
- **Portfolio Insights**: AI-powered portfolio analysis and performance insights
- **Error Analysis**: Intelligent error summarization and root cause analysis

## 🛠️ Tech Stack

### Backend
- **Node.js** with Express.js
- **MySQL** database with connection pooling
- **JWT** for authentication
- **OpenAI API** for AI features
- **Jest** for testing
- **Winston** for logging
- **Docker** for containerization

### Frontend
- **Next.js 16** with App Router
- **React 18** with hooks
- **TailwindCSS** for styling
- **Recharts** for data visualization
- **React Hook Form** for form management
- **Axios** for API communication
- **Jest & React Testing Library** for testing

### DevOps
- **Docker & Docker Compose** for containerization
- **Health checks** for all services
- **Redis** container included, not used by the backend yet
- **Comprehensive logging** with structured logs

## 📋 Prerequisites

- Node.js 20.9+ 
- Docker and Docker Compose
- MySQL 8.0+
- OpenAI API key (optional, for AI features)

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd mini-investment-platform
```

### 2. Environment Setup
Create environment files for both backend and frontend:

**Backend (.env)**
```env
NODE_ENV=development
PORT=3001
DB_HOST=localhost
DB_PORT=3306
DB_NAME=mini_investment_platform
DB_USER=investment_user
DB_PASSWORD=investment_password
# node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=24h
EMAIL_SERVICE_API_KEY=your-email-service-api-key
OPENAI_API_KEY=your-openai-api-key
FRONTEND_URL=http://localhost:3000
```

**Frontend (.env.local)**
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_APP_NAME=Mini Investment Platform
```

Without email credentials, development logs verification and password reset links to the backend console. Without an OpenAI key, AI features use built-in rules.

### 3. Docker Setup (Recommended)
```bash
# Start all services
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### 4. Manual Setup (Alternative)

#### Backend Setup
```bash
cd backend
npm install
npm run dev
```

#### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

#### Database Setup
```bash
# Create database
mysql -u root -p < mysql/init.sql
# Create the application user and let it create test databases
mysql -u root -p < mysql/test-db.sql
```

## 🗄️ Database Schema

The platform uses MySQL with the following main tables:

- **users**: User accounts and profiles
- **investment_products**: Available investment products
- **investments**: User investment records
- **transaction_logs**: API call logging
- **otps**: One-time passwords for verification
- **portfolio_snapshots**: Historical portfolio data

### Seed Data
The database includes:
- Admin user: `admin@example.com` / `AdminPassword123!`
- Regular user: `john.doe@example.com` / `UserPassword123!`
- Sample users with different risk appetites
- Pre-configured investment products
- Sample investment records
- Transaction log examples

## 📋 API Documentation

### Postman Collection

A comprehensive Postman collection is included: `Mini_Investment_Platform_API.postman_collection.json`

**Import Instructions:**
1. Open Postman
2. Click "Import" button
3. Select the `Mini_Investment_Platform_API.postman_collection.json` file
4. The collection includes all API endpoints with example requests

**Collection Features:**
- ✅ All authentication endpoints
- ✅ Product management (CRUD + AI features)
- ✅ Investment operations
- ✅ Portfolio management
- ✅ Transaction logging
- ✅ Admin functions
- ✅ Health checks
- ✅ Auto-token management
- ✅ Environment variables
- ✅ Example requests with realistic data

**Default Admin Account:**
- Email: admin@example.com
- Password: AdminPassword123!

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test                 # Run all tests
npm run test:watch      # Watch mode
npm run test:coverage   # Coverage report
```

### Frontend Tests
```bash
cd frontend
npm test                 # Run all tests
npm run test:watch      # Watch mode
npm run test:coverage   # Coverage report
```

### Test Status
- Backend: 123 API, model and service tests. They need MySQL running, and create their own `mini_investment_platform_test_*` databases.
- Frontend: 12 login page tests.

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/analyze-password-strength` - AI password analysis

### Product Endpoints
- `GET /api/products` - List all products
- `GET /api/products/:id` - Get product details
- `POST /api/products` - Create product (Admin)
- `PUT /api/products/:id` - Update product (Admin)
- `DELETE /api/products/:id` - Delete product (Admin)

### Investment Endpoints
- `GET /api/investments` - Get user investments
- `POST /api/investments` - Create investment
- `GET /api/investments/portfolio/summary` - Portfolio summary
- `GET /api/investments/portfolio/insights` - AI portfolio insights

### Log Endpoints
- `GET /api/logs/transactions` - Transaction logs
- `GET /api/logs/errors` - Error logs
- `GET /api/logs/errors/summary` - AI error summary

## 🔧 Configuration

### Environment Variables

#### Backend
| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment | `development` |
| `PORT` | Server port | `3001` |
| `DB_HOST` | Database host | `localhost` |
| `DB_PORT` | Database port | `3306` |
| `DB_NAME` | Database name | `mini_investment_platform` |
| `JWT_SECRET` | Private random value that signs logins. Unset or placeholder: random per start in development, refuses to start in production | Required in production |
| `DB_SSL` | `true` connects to MySQL over verified TLS. MySQL 8 logins need it in production | `false` |
| `OPENAI_API_KEY` | OpenAI API key | Optional |

#### Frontend
| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API URL | `http://localhost:3001` |
| `NEXT_PUBLIC_APP_NAME` | Application name | `Mini Investment Platform` |

## 🚀 Deployment

### Docker Deployment
```bash
# Build and start all services
docker-compose up -d --build

# Scale services
docker-compose up -d --scale backend=3

# View service status
docker-compose ps
```

### Production Considerations
1. Update environment variables for production
2. Use strong JWT secrets
3. Configure proper CORS settings
4. Set up SSL certificates
5. Configure database backups
6. Set up monitoring and logging

## 📊 Monitoring & Logging

### Health Checks
- Backend: `GET /health`
- Frontend: Built-in Next.js health checks
- Database: Connection status monitoring

### Logging
- **Backend**: Winston with structured logging
- **Frontend**: Console logging with error boundaries
- **Docker**: Container logs with `docker-compose logs`

### Metrics
- API response times
- Error rates
- User activity
- Portfolio performance

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- Input validation and sanitization
- CORS configuration
- Helmet.js security headers
- SQL injection prevention
- XSS protection

## 🤖 AI Features

### Password Strength Analysis
- Real-time password strength assessment, computed locally: passwords are never sent to OpenAI
- Improvement suggestions
- Security recommendations

### Product Recommendations
- Personalized product suggestions
- Risk-based filtering
- Performance-based recommendations

### Portfolio Insights
- Performance analysis
- Risk assessment
- Diversification recommendations
- Market outlook

### Error Analysis
- Intelligent error categorization
- Root cause analysis
- Prevention strategies
- Performance impact assessment

## 📱 Mobile Support

The platform is fully responsive and works on:
- Desktop browsers
- Tablets
- Mobile phones
- Progressive Web App (PWA) ready

## 🛠️ Development

### Code Structure
```
├── backend/
│   ├── src/
│   │   ├── controllers/     # API controllers
│   │   ├── models/         # Database models
│   │   ├── routes/         # API routes
│   │   ├── middleware/     # Custom middleware
│   │   ├── services/       # Business logic
│   │   └── test/          # Test files
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/           # Next.js app router
│   │   ├── components/    # React components
│   │   ├── hooks/         # Custom hooks
│   │   ├── services/      # API services
│   │   └── __tests__/     # Test files
│   └── package.json
├── mysql/
│   └── init.sql          # Database schema
└── docker-compose.yml    # Docker configuration
```

### Adding New Features
1. Create feature branch
2. Implement backend API
3. Add frontend components
4. Write tests
5. Update documentation
6. Submit pull request

## 🐛 Troubleshooting

### Common Issues

#### Database Connection Issues
```bash
# Check database status
docker-compose ps mysql

# View database logs
docker-compose logs mysql

# Restart database
docker-compose restart mysql
```

#### API Connection Issues
```bash
# Check backend status
curl http://localhost:3001/health

# View backend logs
docker-compose logs backend
```

#### Frontend Build Issues
```bash
# Clear Next.js cache
rm -rf frontend/.next

# Reinstall dependencies
cd frontend && npm install
```

## 📄 License

This is a personal project.

## 👥 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📞 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

## 🎯 Future Enhancements

- Real-time notifications
- Advanced charting capabilities
- Mobile app development
- Social trading features
- Advanced AI insights
- Multi-currency support
- Tax reporting features
- Integration with external brokers

---

**Built by [Maulik Gupta](https://github.com/oniichan-maulik)**
