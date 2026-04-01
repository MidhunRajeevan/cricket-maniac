import { useNavigate } from 'react-router-dom';
import { getUser, getToken, clearAuth, isAdmin as checkIsAdmin } from '../store/authStore';

const useAuth = () => {
  const navigate = useNavigate();

  const user = getUser();
  const token = getToken();
  const isAdmin = checkIsAdmin();

  const logout = () => {
    clearAuth();
    navigate('/login');
  };

  return { user, token, isAdmin, logout };
};

export default useAuth;
