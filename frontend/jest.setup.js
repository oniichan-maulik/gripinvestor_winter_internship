import '@testing-library/jest-dom';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
      forward: jest.fn(),
      refresh: jest.fn(),
    };
  },
  useSearchParams() {
    return new URLSearchParams();
  },
  usePathname() {
    return '/';
  },
}));

// Mock Next.js Link component
jest.mock('next/link', () => {
  return ({ children, href, ...props }) => {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  };
});

// Mock environment variables
process.env.NEXT_PUBLIC_API_URL = 'http://localhost:3001';
process.env.NEXT_PUBLIC_APP_NAME = 'Mini Investment Platform';

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock;

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
};

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
};

// Mock fetch
global.fetch = jest.fn();

// Mock react-hot-toast
jest.mock('react-hot-toast', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
    warning: jest.fn(),
  },
  Toaster: () => null,
}));

// Mock recharts components
jest.mock('recharts', () => ({
  ResponsiveContainer: ({ children }) => <div data-testid="responsive-container">{children}</div>,
  PieChart: ({ children }) => <div data-testid="pie-chart">{children}</div>,
  Pie: ({ children }) => <div data-testid="pie">{children}</div>,
  Cell: () => <div data-testid="cell" />,
  LineChart: ({ children }) => <div data-testid="line-chart">{children}</div>,
  Line: () => <div data-testid="line" />,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: () => <div data-testid="legend" />,
  BarChart: ({ children }) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => <div data-testid="bar" />,
}));

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: 'div',
    button: 'button',
    span: 'span',
    p: 'p',
    h1: 'h1',
    h2: 'h2',
    h3: 'h3',
    h4: 'h4',
    h5: 'h5',
    h6: 'h6',
  },
  AnimatePresence: ({ children }) => children,
}));

// Mock react-query
jest.mock('react-query', () => ({
  useQuery: jest.fn(),
  useMutation: jest.fn(),
  QueryClient: jest.fn(),
  QueryClientProvider: ({ children }) => children,
}));

// Mock react-hook-form
jest.mock('react-hook-form', () => ({
  useForm: () => ({
    register: jest.fn(),
    handleSubmit: jest.fn((fn) => fn),
    formState: { errors: {} },
    watch: jest.fn(),
    setValue: jest.fn(),
    reset: jest.fn(),
  }),
}));

// Global test utilities
global.testUtils = {
  // Mock API responses
  mockApiResponse: (data, success = true) => ({
    success,
    data,
    message: success ? 'Success' : 'Error',
  }),

  // Mock user data
  mockUser: {
    id: 1,
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    isAdmin: false,
    isVerified: true,
    riskAppetite: 'moderate',
  },

  // Mock admin user
  mockAdminUser: {
    id: 1,
    email: 'admin@gripinvest.com',
    firstName: 'Admin',
    lastName: 'User',
    isAdmin: true,
    isVerified: true,
    riskAppetite: 'moderate',
  },

  // Mock product data
  mockProduct: {
    id: 1,
    name: 'Test Product',
    description: 'A test investment product',
    category: 'stocks',
    risk_level: 'medium',
    expected_return: 8.5,
    minimum_investment: 1000,
    maximum_investment: 100000,
    current_price: 50.00,
    currency: 'USD',
    is_active: true,
    created_at: '2024-01-01T00:00:00.000Z',
  },

  // Mock investment data
  mockInvestment: {
    id: 1,
    user_id: 1,
    product_id: 1,
    amount: 5000,
    units: 100,
    purchase_price: 50.00,
    current_value: 5250.00,
    status: 'active',
    investment_date: '2024-01-01T00:00:00.000Z',
    product_name: 'Test Product',
    product_category: 'stocks',
    product_risk_level: 'medium',
    gain_loss: 250.00,
    gain_loss_percentage: 5.0,
  },

  // Mock portfolio summary
  mockPortfolioSummary: {
    total_investments: 5,
    total_invested: 25000,
    current_value: 26250,
    total_gain_loss: 1250,
    overall_return_percentage: 5.0,
    avg_return_percentage: 5.0,
    first_investment_date: '2024-01-01T00:00:00.000Z',
    last_investment_date: '2024-01-15T00:00:00.000Z',
  },

  // Mock transaction log
  mockTransactionLog: {
    id: 1,
    user_id: 1,
    email: 'test@example.com',
    method: 'GET',
    endpoint: '/api/products',
    status_code: 200,
    response_time_ms: 150,
    ip_address: '127.0.0.1',
    created_at: '2024-01-01T00:00:00.000Z',
  },

  // Wait for async operations
  wait: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

  // Create mock fetch response
  createMockFetch: (data, status = 200) => {
    return Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      json: () => Promise.resolve(data),
      text: () => Promise.resolve(JSON.stringify(data)),
    });
  },
};

// Suppress console warnings in tests
const originalConsoleWarn = console.warn;
const originalConsoleError = console.error;

beforeAll(() => {
  console.warn = jest.fn();
  console.error = jest.fn();
});

afterAll(() => {
  console.warn = originalConsoleWarn;
  console.error = originalConsoleError;
});

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks();
  localStorageMock.clear();
});
