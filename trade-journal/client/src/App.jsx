import { Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './components/AppLayout.jsx';
import JournalPage from './pages/JournalPage.jsx';
import TradeFormPage from './pages/TradeFormPage.jsx';
import TradeDetailPage from './pages/TradeDetailPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<JournalPage />} />
        <Route path="trades/new" element={<TradeFormPage />} />
        <Route path="trades/:id" element={<TradeDetailPage />} />
        <Route path="trades/:id/edit" element={<TradeFormPage />} />
      </Route>

      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
