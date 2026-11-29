import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button, EmptyState } from '../components/ui.jsx';

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen items-center justify-center bg-app-gradient px-4">
      <div className="w-full max-w-md">
        <EmptyState
          icon={Compass}
          title="Page not found"
          description="The page you're looking for doesn't exist or has moved."
          action={<Button onClick={() => navigate('/')}>Go to journal</Button>}
        />
      </div>
    </div>
  );
}
