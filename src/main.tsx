import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import './index.scss';
import App from './App.tsx';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CourseCreateProvider } from './assets/shared/hooks/useCourseCreate.tsx';

const queryClient = new QueryClient();
const container = document.getElementById('root');

if (container) {
  const root = createRoot(container);
  root.render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <CourseCreateProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </CourseCreateProvider>
      </QueryClientProvider>
    </StrictMode>
  );
}
