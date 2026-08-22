import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext({
  user: null,
  profile: null,
  role: 'Admin', // 'Admin' | 'Doctor' | 'Receptionist' | 'Patient'
  loading: true,
  login: async () => {},
  signupPatient: async () => {},
  logout: async () => {},
  switchRole: () => {}, // Helper for dev role switching UI preview (Does NOT touch DB profiles.role)
  hasPermission: () => true
});

export const ROLE_PERMISSIONS = {
  Admin: ['*'],
  Receptionist: ['dashboard', 'patients', 'doctors', 'departments', 'appointments', 'payments', 'receptionists'],
  Doctor: ['dashboard', 'patients', 'doctors', 'departments', 'appointments', 'medical-records', 'prescriptions', 'ai-assistant'],
  Patient: ['dashboard', 'appointments', 'medical-records', 'prescriptions', 'payments', 'doctors', 'departments']
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [role, setRole] = useState('Patient');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        fetchProfile(session.user.id);
      } else {
        setUser(null);
        setProfile(null);
        setRole('Patient');
        setLoading(false);
      }
    });

    // Listen strictly to Auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session?.user) {
        setUser(null);
        setProfile(null);
        setRole('Patient');
        setLoading(false);
      } else if (session?.user) {
        setUser(session.user);
        fetchProfile(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (!error && data) {
        setProfile(data);
        if (data.role) setRole(data.role);
      }
    } catch (err) {
      console.error('Error fetching user profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const signupPatient = async (email, password, fullName, phone) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
    
    // 1. Create Auth User
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, role: 'Patient' }
      }
    });

    if (error) throw error;

    if (data.user) {
      // 2. Create Profile as 'Patient'
      await supabase.from('profiles').insert([{
        id: data.user.id,
        full_name: fullName,
        email,
        role: 'Patient',
        phone
      }]);

      // 3. Create linked Patient record
      const mrn = `MRN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      await supabase.from('patients').insert([{
        user_id: data.user.id,
        medical_record_number: mrn,
        full_name: fullName,
        date_of_birth: '1995-01-01',
        gender: 'Male',
        phone: phone || '+1 (555) 000-0000',
        email: email,
        blood_group: 'O+'
      }]);
    }

    return data;
  };

  const logout = async () => {
    try {
      setLoading(true);
      if (isSupabaseConfigured && supabase) {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.error('Error during signOut:', err);
    } finally {
      setUser(null);
      setProfile(null);
      setRole('Patient');
      setLoading(false);
    }
  };

  // UI role switcher preview ONLY - does NOT touch database profiles.role
  const switchRole = (newRole) => {
    if (['Admin', 'Doctor', 'Receptionist', 'Patient'].includes(newRole)) {
      setRole(newRole);
    }
  };

  const hasPermission = (pageKey) => {
    if (!role) return false;
    const allowed = ROLE_PERMISSIONS[role] ?? [];
    return allowed.includes('*') || allowed.includes(pageKey);
  };

  return (
    <AuthContext.Provider value={{
      user,
      profile,
      role,
      loading,
      login,
      signupPatient,
      logout,
      switchRole,
      hasPermission
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
