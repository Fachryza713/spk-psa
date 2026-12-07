import { Route, Routes } from 'react-router-dom';
import { SetupOk } from './routes/SetupOk';

// Router sementara dari prompt 00. Route lengkap (FSD §2.1) dibuat di prompt 05.
export function App() {
  return (
    <Routes>
      <Route path="/" element={<SetupOk />} />
    </Routes>
  );
}
