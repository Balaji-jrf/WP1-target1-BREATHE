import { render, screen } from '@testing-library/react';

jest.mock('react-pdf', () => ({
  __esModule: true,
  Document: ({ children }) => <div>{children}</div>,
  Page: () => <div data-testid="pdf-page" />,
  pdfjs: { GlobalWorkerOptions: {} },
}));

jest.mock('react-pdf/dist/Page/AnnotationLayer.css', () => ({}), { virtual: true });
jest.mock('react-pdf/dist/Page/TextLayer.css', () => ({}), { virtual: true });

import App from './App';

beforeEach(() => {
  localStorage.setItem('breathe_auth', JSON.stringify({
    username: 'demo-user',
    role: 'admin',
    permissions: ['extract', 'history', 'database', 'taxonomy', 'llm', 'atlas'],
    token: 't',
  }));
});

afterEach(() => {
  localStorage.clear();
});

test('renders the shell with the upload workspace and Knowledge Vault', () => {
  render(<App />);
  expect(screen.getByText('ArchiveLens')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /upload & digitize/i })).toBeInTheDocument();
  expect(screen.getByText(/drop documents here/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /knowledge vault/i })).toBeInTheDocument();
});
