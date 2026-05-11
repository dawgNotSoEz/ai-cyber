# SentinelX - Frontend Architecture

## 1. Technology Stack

- **Framework**: React 18+
- **Language**: TypeScript
- **Build Tool**: Vite
- **State Management**: Zustand (global) + React Query (server state)
- **Styling**: Tailwind CSS + CSS Modules
- **UI Components**: Custom built (Headless UI patterns)
- **Routing**: React Router v6
- **Forms**: React Hook Form + Zod
- **HTTP Client**: Axios with interceptors
- **Notifications**: Custom Toast system
- **Charts**: Recharts
- **Testing**: Jest + React Testing Library

---

## 2. Project Structure

```
frontend/
├── src/
│   ├── pages/                  # Page components (routes)
│   ├── components/             # Reusable components
│   ├── hooks/                  # Custom React hooks
│   ├── services/               # API services & business logic
│   ├── store/                  # Zustand stores
│   ├── types/                  # TypeScript types & interfaces
│   ├── utils/                  # Utility functions
│   ├── styles/                 # Global styles
│   ├── App.tsx                 # Root component
│   └── main.tsx                # Entry point
├── public/                     # Static assets
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

---

## 3. Component Architecture

### 3.1 Component Hierarchy

```
App (Root)
├── Router
│   ├── PublicLayout
│   │   ├── Landing
│   │   ├── Login
│   │   └── Register
│   └── PrivateLayout (Protected Routes)
│       ├── Navbar
│       ├── Sidebar
│       ├── MainContent
│       │   ├── Dashboard
│       │   ├── Incidents
│       │   │   ├── IncidentList
│       │   │   ├── IncidentDetail
│       │   │   └── CreateIncident
│       │   ├── Analytics
│       │   ├── Reports
│       │   ├── Users
│       │   ├── AuditLogs
│       │   └── Settings
│       └── Footer
└── Toast Container (Global)
```

### 3.2 Component Types

#### Container Components (Smart)
- Connect to Redux/Zustand stores
- Handle business logic
- Make API calls
- Manage component state
- Pass data to presentational components

Example: `IncidentListContainer.tsx`
```typescript
import { useIncidents } from '@/hooks/useIncidents';
import IncidentList from './IncidentList';

export const IncidentListContainer = () => {
  const { incidents, loading, error, filters, setFilters } = useIncidents();
  
  return <IncidentList incidents={incidents} loading={loading} />;
};
```

#### Presentational Components (Dumb)
- Pure functions receiving props
- No side effects
- Reusable across app
- Easy to test
- Focus on UI rendering

Example: `IncidentList.tsx`
```typescript
interface IncidentListProps {
  incidents: Incident[];
  loading: boolean;
  onIncidentClick: (id: string) => void;
}

export const IncidentList: React.FC<IncidentListProps> = ({
  incidents,
  loading,
  onIncidentClick,
}) => {
  if (loading) return <Loading />;
  
  return (
    <div className="incident-list">
      {incidents.map((incident) => (
        <IncidentCard 
          key={incident.id} 
          incident={incident}
          onClick={() => onIncidentClick(incident.id)}
        />
      ))}
    </div>
  );
};
```

---

## 4. State Management Strategy

### 4.1 Global State (Zustand)

**When to Use**:
- Authentication state
- User profile
- Notifications/Toasts
- UI preferences (theme, sidebar toggle)
- App-wide settings

**Example Store**:
```typescript
// src/store/authStore.ts
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  login: (user: User, tokens: Tokens) => void;
  logout: () => void;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthStore>(
  devtools((set) => ({
    user: null,
    isAuthenticated: false,
    login: (user, tokens) => {
      localStorage.setItem('accessToken', tokens.access_token);
      localStorage.setItem('refreshToken', tokens.refresh_token);
      set({ user, isAuthenticated: true });
    },
    logout: () => {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      set({ user: null, isAuthenticated: false });
    },
    setUser: (user) => set({ user }),
  }))
);
```

### 4.2 Server State (React Query)

**When to Use**:
- API data (incidents, users, evidence)
- Cache management
- Automatic refetching
- Pagination/infinite queries

**Example Hook**:
```typescript
// src/hooks/useIncidents.ts
import { useQuery } from '@tanstack/react-query';
import { getIncidents } from '@/services/incident.service';

export const useIncidents = (filters?: IncidentFilters) => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['incidents', filters],
    queryFn: () => getIncidents(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });

  return { incidents: data?.data || [], isLoading, error, refetch };
};
```

### 4.3 Local State (React.useState)

**When to Use**:
- Form inputs
- UI toggles (modal, dropdown)
- Component-specific state
- Temporary values

```typescript
const [formData, setFormData] = useState<IncidentForm>({
  title: '',
  description: '',
  category: 'PHISHING',
});

const [showModal, setShowModal] = useState(false);
```

---

## 5. Styling Architecture

### 5.1 Tailwind CSS Setup

```javascript
// tailwind.config.js
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: '#0066ff',
        secondary: '#00d9ff',
        danger: '#ff3366',
        success: '#00cc77',
        warning: '#ffaa00',
        dark: '#0a0e27',
        darker: '#050812',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
};
```

### 5.2 Theme System

```typescript
// src/utils/theme.ts
export const themes = {
  dark: {
    bg: 'bg-darker',
    card: 'bg-dark border border-gray-800',
    text: 'text-gray-200',
    accent: 'text-secondary',
  },
  light: {
    bg: 'bg-gray-50',
    card: 'bg-white border border-gray-200',
    text: 'text-gray-900',
    accent: 'text-primary',
  },
};

// src/hooks/useTheme.ts
export const useTheme = () => {
  const [isDark, setIsDark] = useLocalStorage('theme', true);
  
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return { isDark, toggleTheme: () => setIsDark(!isDark) };
};
```

---

## 6. Custom Hooks

### 6.1 Authentication Hook

```typescript
// src/hooks/useAuth.ts
export const useAuth = () => {
  const { user, isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();

  const login = async (email: string, password: string) => {
    try {
      const response = await authService.login(email, password);
      useAuthStore.getState().login(response.user, response.tokens);
      return true;
    } catch (error) {
      throw error;
    }
  };

  return { user, isAuthenticated, login, logout };
};
```

### 6.2 Form Validation Hook

```typescript
// src/hooks/useFormValidation.ts
export const useFormValidation = <T extends Record<string, any>>(
  schema: ZodSchema,
  onSubmit: (data: T) => Promise<void>
) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<T>({
    resolver: zodResolver(schema),
  });

  const onSubmitHandler = handleSubmit(async (data) => {
    try {
      await onSubmit(data);
    } catch (error) {
      console.error(error);
    }
  });

  return { register, handleSubmit: onSubmitHandler, errors, isSubmitting, reset };
};
```

### 6.3 Debounce Hook

```typescript
// src/hooks/useDebounce.ts
export const useDebounce = <T>(value: T, delay: number = 500): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
};
```

---

## 7. Pages (Routes)

### 7.1 Landing Page
- Hero section
- Features overview
- Call-to-action
- Unauthenticated route

### 7.2 Authentication Pages
- Login page
- Register page (with email verification)
- Forgot password page
- Reset password page

### 7.3 Dashboard Page
```typescript
// src/pages/Dashboard.tsx
export const Dashboard: React.FC = () => {
  const { stats, loading } = useAnalytics();

  if (loading) return <LoadingSpinner />;

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-3xl font-bold">Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard title="Total Incidents" value={stats.total} trend="up" />
        <StatCard title="Open Incidents" value={stats.open} trend="down" />
        <StatCard title="Critical" value={stats.critical} />
        <StatCard title="Avg Resolution" value={`${stats.avgTime}h`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <IncidentTrendChart data={stats.trendData} />
        <SeverityDistributionChart data={stats.severityData} />
      </div>
    </div>
  );
};
```

### 7.4 Incident Management Pages

**IncidentList.tsx**
```typescript
// src/pages/Incidents/IncidentList.tsx
export const IncidentList: React.FC = () => {
  const [filters, setFilters] = useState<IncidentFilters>({
    page: 1,
    limit: 20,
    status: undefined,
    severity: undefined,
  });

  const { incidents, total, isLoading } = useIncidents(filters);

  return (
    <div className="p-6 space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Incidents</h1>
        <Button onClick={() => navigate('/incidents/new')}>
          Create Incident
        </Button>
      </div>

      <IncidentFilters filters={filters} onChange={setFilters} />
      <IncidentTable incidents={incidents} loading={isLoading} />
      <Pagination 
        current={filters.page} 
        total={total}
        onChange={(page) => setFilters({ ...filters, page })}
      />
    </div>
  );
};
```

**IncidentDetail.tsx**
```typescript
// src/pages/Incidents/IncidentDetail.tsx
export const IncidentDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { incident, loading } = useIncident(id!);
  const [activeTab, setActiveTab] = useState<'overview' | 'evidence' | 'ai' | 'timeline'>('overview');

  if (loading) return <LoadingSpinner />;
  if (!incident) return <NotFound />;

  return (
    <div className="p-6 space-y-6">
      <IncidentHeader incident={incident} />
      
      <Tabs value={activeTab} onChange={setActiveTab}>
        <Tab value="overview">
          <IncidentOverview incident={incident} />
        </Tab>
        <Tab value="evidence">
          <EvidenceSection incident_id={incident.id} />
        </Tab>
        <Tab value="ai">
          <AIRecommendations incident={incident} />
        </Tab>
        <Tab value="timeline">
          <IncidentTimeline incident={incident} />
        </Tab>
      </Tabs>
    </div>
  );
};
```

---

## 8. Reusable Components

### 8.1 Form Components

```typescript
// src/components/Form/Input.tsx
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helper?: string;
}

export const Input: React.FC<InputProps> = ({ 
  label, 
  error, 
  helper,
  className,
  ...props 
}) => (
  <div className="space-y-1">
    {label && <label className="block text-sm font-medium">{label}</label>}
    <input
      className={classNames(
        'w-full px-3 py-2 border rounded-lg',
        'bg-dark border-gray-700 text-white',
        'focus:outline-none focus:border-secondary',
        error && 'border-danger',
        className
      )}
      {...props}
    />
    {error && <p className="text-sm text-danger">{error}</p>}
    {helper && <p className="text-sm text-gray-400">{helper}</p>}
  </div>
);
```

### 8.2 UI Components

```typescript
// src/components/Common/Button.tsx
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading,
  icon,
  children,
  className,
  disabled,
  ...props
}) => {
  const variants = {
    primary: 'bg-primary hover:bg-blue-600 text-white',
    secondary: 'bg-secondary hover:bg-cyan-400 text-black',
    danger: 'bg-danger hover:bg-red-700 text-white',
    ghost: 'bg-transparent hover:bg-gray-800 text-gray-200',
  };

  const sizes = {
    sm: 'px-3 py-1 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  return (
    <button
      className={classNames(
        'rounded-lg font-medium transition-colors',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  );
};
```

### 8.3 Data Display Components

```typescript
// src/components/Table/DataTable.tsx
interface Column<T> {
  key: keyof T;
  label: string;
  render?: (value: any, row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  onRowClick?: (row: T) => void;
}

export const DataTable = <T extends { id: string }>({
  columns,
  data,
  loading,
  onRowClick,
}: DataTableProps<T>) => {
  const [sortBy, setSortBy] = useState<keyof T | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  if (loading) return <TableSkeleton />;

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-800">
      <table className="w-full">
        <thead className="bg-gray-900 border-b border-gray-800">
          <tr>
            {columns.map((col) => (
              <th
                key={String(col.key)}
                className="px-6 py-3 text-left text-sm font-semibold text-gray-300"
                onClick={() => {
                  if (col.sortable) {
                    setSortBy(col.key);
                    setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
                  }
                }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr
              key={row.id}
              className="border-b border-gray-800 hover:bg-gray-800/50 cursor-pointer"
              onClick={() => onRowClick?.(row)}
            >
              {columns.map((col) => (
                <td key={String(col.key)} className="px-6 py-3 text-gray-300">
                  {col.render 
                    ? col.render(row[col.key], row)
                    : String(row[col.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
```

---

## 9. API Service Layer

```typescript
// src/services/api.ts
import axios, { AxiosInstance } from 'axios';
import { useAuthStore } from '@/store/authStore';

const API_URL = import.meta.env.VITE_API_URL || 'https://api.sentinelx.com/api/v1';

const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Attempt token refresh
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        const response = await axios.post(`${API_URL}/auth/refresh-token`, {
          refresh_token: refreshToken,
        });
        
        localStorage.setItem('accessToken', response.data.data.access_token);
        
        // Retry original request
        error.config.headers.Authorization = `Bearer ${response.data.data.access_token}`;
        return apiClient(error.config);
      } catch (refreshError) {
        useAuthStore.getState().logout();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
```

### 9.1 Service Example

```typescript
// src/services/incident.service.ts
import apiClient from './api';

interface GetIncidentsParams {
  page?: number;
  limit?: number;
  status?: string;
  severity?: string;
  search?: string;
}

export const incidentService = {
  getAll: (params?: GetIncidentsParams) =>
    apiClient.get('/incidents', { params }),
  
  getById: (id: string) =>
    apiClient.get(`/incidents/${id}`),
  
  create: (data: CreateIncidentDto) =>
    apiClient.post('/incidents', data),
  
  update: (id: string, data: UpdateIncidentDto) =>
    apiClient.put(`/incidents/${id}`, data),
  
  assign: (id: string, analyst_id: string) =>
    apiClient.put(`/incidents/${id}/assign`, { assigned_analyst_id: analyst_id }),
  
  updateStatus: (id: string, status: IncidentStatus) =>
    apiClient.put(`/incidents/${id}/status`, { status }),
  
  delete: (id: string) =>
    apiClient.delete(`/incidents/${id}`),
};
```

---

## 10. Error Handling

### 10.1 Error Boundary Component

```typescript
// src/components/Common/ErrorBoundary.tsx
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 bg-danger/10 border border-danger rounded-lg">
          <h2 className="text-lg font-semibold text-danger">Something went wrong</h2>
          <p className="text-gray-400">{this.state.error?.message}</p>
          <Button 
            onClick={() => window.location.href = '/'}
            className="mt-4"
          >
            Go to Home
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### 10.2 API Error Handling

```typescript
// src/utils/errors.ts
export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.error?.message;
    if (message) return message;
    
    switch (error.response?.status) {
      case 400: return 'Invalid request';
      case 401: return 'Unauthorized';
      case 403: return 'Access denied';
      case 404: return 'Not found';
      case 429: return 'Too many requests';
      case 500: return 'Server error';
      default: return 'An error occurred';
    }
  }
  
  return 'An unexpected error occurred';
};
```

---

## 11. Performance Optimization

### 11.1 Code Splitting

```typescript
// src/App.tsx
import { lazy, Suspense } from 'react';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Incidents = lazy(() => import('./pages/Incidents'));

export const App = () => (
  <Routes>
    <Route 
      path="/dashboard" 
      element={
        <Suspense fallback={<LoadingSpinner />}>
          <Dashboard />
        </Suspense>
      } 
    />
  </Routes>
);
```

### 11.2 Memoization

```typescript
// src/components/IncidentCard.tsx
const IncidentCard = React.memo<IncidentCardProps>(
  ({ incident, onSelect }) => (
    <div onClick={() => onSelect(incident.id)}>
      {/* Component content */}
    </div>
  )
);
```

### 11.3 React Query Configuration

```typescript
// src/main.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      cacheTime: 10 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.render(
  <QueryClientProvider client={queryClient}>
    <App />
  </QueryClientProvider>,
  document.getElementById('root')
);
```

---

## 12. Type Definitions

```typescript
// src/types/index.ts
export interface User {
  id: string;
  email: string;
  full_name: string;
  organization: string;
  role: Role;
  created_at: string;
}

export interface Incident {
  id: string;
  incident_id_display: string;
  title: string;
  description: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  status: IncidentStatus;
  risk_score: number;
  created_by: User;
  assigned_analyst?: User;
  created_at: string;
  updated_at: string;
}

export interface Evidence {
  id: string;
  incident_id: string;
  file_name: string;
  file_size: number;
  file_hash: string;
  uploaded_by: User;
  upload_time: string;
}

export enum IncidentCategory {
  PHISHING = 'PHISHING',
  MALWARE = 'MALWARE',
  RANSOMWARE = 'RANSOMWARE',
  DATA_BREACH = 'DATA_BREACH',
  WEB_ATTACK = 'WEB_ATTACK',
  NETWORK_INTRUSION = 'NETWORK_INTRUSION',
  SOCIAL_ENGINEERING = 'SOCIAL_ENGINEERING',
}

export enum IncidentSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum IncidentStatus {
  REPORTED = 'REPORTED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  INVESTIGATING = 'INVESTIGATING',
  CONTAINED = 'CONTAINED',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}
```

---

## 13. Testing Strategy

```typescript
// src/__tests__/components/Button.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '@/components/Common/Button';

describe('Button Component', () => {
  it('renders correctly', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('handles click events', async () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click</Button>);
    
    await userEvent.click(screen.getByText('Click'));
    expect(handleClick).toHaveBeenCalled();
  });

  it('disables when loading', () => {
    render(<Button loading>Click me</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
```

---

*Last Updated: May 11, 2024*
