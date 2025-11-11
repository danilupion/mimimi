import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import { CreatePage } from './routes/CreatePage.tsx';
import { ErrorPage } from './routes/ErrorPage.tsx';
import { RootLayout } from './routes/RootLayout.tsx';
import { SharePage } from './routes/SharePage.tsx';

const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <CreatePage /> },
      { path: 'm/:code', element: <SharePage /> },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
