import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { consumeGoogleRedirectCallback, updateUserProfile } from '../services/authApi';
import { AuthContext } from './authContextDef';

function getSavedUser() {
  try {
    const user = JSON.parse(localStorage.getItem('skyflow_user'));
    return user?.email ? user : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authDefaultTab, setAuthDefaultTab] = useState('signin');
  const [authMessage, setAuthMessage] = useState('');
  const [currentUser, setCurrentUser] = useState(getSavedUser);
  const afterLoginRef = useRef(null);
  const afterCloseRef = useRef(null);

  const openAuth = useCallback((tab = 'signin', message = '', onSuccess = null, onClose = null) => {
    setAuthDefaultTab(tab);
    setAuthMessage(message);
    afterLoginRef.current = onSuccess;
    afterCloseRef.current = onClose;
    setIsAuthOpen(true);
  }, []);

  const closeAuth = useCallback((runOnClose = true) => {
    setIsAuthOpen(false);
    setAuthMessage('');
    afterLoginRef.current = null;
    const onClose = afterCloseRef.current;
    afterCloseRef.current = null;
    if (runOnClose && onClose) onClose();
  }, []);

  const handleLoginSuccess = useCallback((user) => {
    if (!user?.email) return;
    localStorage.setItem('skyflow_user', JSON.stringify(user));
    setCurrentUser(user);
    setIsAuthOpen(false);
    setAuthMessage('');
    afterCloseRef.current = null;
    afterLoginRef.current?.(user);
    afterLoginRef.current = null;
  }, []);

  useEffect(() => {
    let active = true;
    consumeGoogleRedirectCallback().then((result) => {
      if (!active || !result) return;
      if (result.user) {
        handleLoginSuccess(result.user);
        const currentPath = `${window.location.pathname}${window.location.search}`;
        if (result.returnTo && result.returnTo !== currentPath) {
          navigate(result.returnTo, { replace: true });
        }
      } else if (result.error) {
        openAuth('signin', result.error);
      }
    });
    return () => {
      active = false;
    };
  }, [handleLoginSuccess, navigate, openAuth]);

  const updateProfile = async (updates) => {
    if (!currentUser) return { success: false };
    const nextUser = { ...currentUser, ...updates };
    const res = await updateUserProfile(nextUser);

    if (res.success && res.user) {
      const synced = { ...nextUser, ...res.user };
      localStorage.setItem('skyflow_user', JSON.stringify(synced));
      setCurrentUser(synced);
    } else if (res.offline) {
      localStorage.setItem('skyflow_user', JSON.stringify(nextUser));
      setCurrentUser(nextUser);
    }
    return res;
  };

  const handleLogout = () => {
    localStorage.removeItem('skyflow_user');
    afterLoginRef.current = null;
    afterCloseRef.current = null;
    setCurrentUser(null);
  };

  const isLoggedIn = Boolean(currentUser?.email);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isLoggedIn,
        isAuthOpen,
        authDefaultTab,
        authMessage,
        openAuth,
        closeAuth,
        handleLoginSuccess,
        updateProfile,
        handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
