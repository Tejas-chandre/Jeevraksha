import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  authService,
  getRoleDashboardPath,
  ROLES,
} from '../services/authService';

import {
  hydrateFarmerData,
} from '../services/farmerDataService';

import {
  hydrateParavetData,
} from '../services/paravetDataService';

import {
  hydrateVetData,
} from '../services/vetDataService';

import {
  hydrateLaboratoryData,
} from '../services/laboratoryDataService';

import {
  hydrateDealerData,
} from '../services/dealerDataService';

import {
  setLaboratoryUser,
} from '../pages/laboratory/laboratoryStorage';

import {
  clearUserCache,
} from '../services/roleDataStore';

const AuthContext = createContext(null);

// ============================================================
// ROLE DATA HYDRATION
// ============================================================

const hydrateRoleData = async (
  currentUser
) => {
  if (!currentUser?.id) {
    return;
  }

  if (
    currentUser.role ===
    ROLES.FARMER
  ) {
    await hydrateFarmerData(
      currentUser.id
    );
  }

  if (
    currentUser.role ===
    ROLES.PARAVETERINARY
  ) {
    await hydrateParavetData(
      currentUser.id
    );
  }

  if (
    currentUser.role ===
    ROLES.VETERINARIAN
  ) {
    await hydrateVetData(
      currentUser.id
    );
  }

  if (
    currentUser.role ===
    ROLES.LABORATORY
  ) {
    setLaboratoryUser(
      currentUser.id
    );

    await hydrateLaboratoryData(
      currentUser.id
    );
  }

  if (
    currentUser.role ===
    ROLES.DEALER
  ) {
    await hydrateDealerData(
      currentUser.id
    );
  }
};

// ============================================================
// PREPARE USER
// ============================================================

const prepareUser = async (
  currentUser
) => {
  if (!currentUser) {
    return null;
  }

  await hydrateRoleData(
    currentUser
  );

  return {
    ...currentUser,
    __dataVersion: Date.now(),
  };
};

// ============================================================
// AUTH PROVIDER
// ============================================================

export const AuthProvider = ({
  children,
}) => {
  const [user, setUser] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  // ----------------------------------------------------------
  // RESTORE SESSION
  // ----------------------------------------------------------

  useEffect(() => {
    let mounted = true;

    const restoreSession =
      async () => {
        try {
          const currentUser =
            await authService.refresh();

          const hydratedUser =
            await prepareUser(
              currentUser
            );

          if (mounted) {
            setUser(
              hydratedUser
            );
          }
        } catch (error) {
          console.error(
            '[JeevRaksha] Session restore failed:',
            error
          );

          if (mounted) {
            setUser(null);
          }
        } finally {
          if (mounted) {
            setLoading(false);
          }
        }
      };

    restoreSession();

    return () => {
      mounted = false;
    };
  }, []);

  // ----------------------------------------------------------
  // IMPORTANT:
  // REACT TO FARMER DATA CHANGES
  // ----------------------------------------------------------

  useEffect(() => {
    const handleDataSync = (
      event
    ) => {
      const changedUserId =
        event.detail?.userId;

      if (
        !changedUserId ||
        !user?.id ||
        changedUserId !== user.id
      ) {
        return;
      }

      // Change the user object reference.
      // Every Farmer page using [user] will
      // automatically reload its data from cache.
      setUser((current) => {
        if (!current) {
          return current;
        }

        return {
          ...current,
          __dataVersion: Date.now(),
        };
      });
    };

    window.addEventListener(
      'jeevraksha:data-sync',
      handleDataSync
    );

    return () => {
      window.removeEventListener(
        'jeevraksha:data-sync',
        handleDataSync
      );
    };
  }, [user?.id]);

  // ----------------------------------------------------------
  // SET AUTHENTICATED USER
  // ----------------------------------------------------------

  const setAuthenticatedUser =
    async (currentUser) => {
      const hydratedUser =
        await prepareUser(
          currentUser
        );

      setUser(
        hydratedUser
      );

      return hydratedUser;
    };

  // ----------------------------------------------------------
  // AUTH METHODS
  // ----------------------------------------------------------

  const requestRegistrationOtp =
    async (userData) =>
      authService.requestRegistrationOtp(
        userData
      );

  const verifyRegistrationOtp =
    async (
      mobile,
      otp
    ) =>
      setAuthenticatedUser(
        await authService.verifyRegistrationOtp(
          mobile,
          otp
        )
      );

  const loginWithPassword =
    async (
      email,
      password,
      role
    ) =>
      setAuthenticatedUser(
        await authService.loginWithPassword(
          email,
          password,
          role
        )
      );

  const requestFarmerLoginOtp =
    async (mobile) =>
      authService.requestFarmerLoginOtp(
        mobile
      );

  const verifyFarmerLoginOtp =
    async (
      mobile,
      otp
    ) =>
      setAuthenticatedUser(
        await authService.verifyFarmerLoginOtp(
          mobile,
          otp
        )
      );

  const requestDealerLoginOtp =
    async (mobile) =>
      authService.requestDealerLoginOtp(
        mobile
      );

  const verifyDealerLoginOtp =
    async (
      mobile,
      otp
    ) =>
      setAuthenticatedUser(
        await authService.verifyDealerLoginOtp(
          mobile,
          otp
        )
      );

  const updateProfile =
    async (payload) => {
      let resultPayload = payload;
      const res = await authService.updateProfile(payload);
      if (res) resultPayload = res;
      const mergedUser = { ...(user || {}), ...payload, ...(resultPayload || {}) };
      return setAuthenticatedUser(mergedUser);
    };

  const requestPasswordResetOtp =
    async (mobile) =>
      authService.requestPasswordResetOtp(
        mobile
      );

  const verifyPasswordResetOtp =
    async (
      mobile,
      otp
    ) =>
      authService.verifyPasswordResetOtp(
        mobile,
        otp
      );

  const resetPassword =
    async (
      resetToken,
      newPassword
    ) =>
      authService.resetPassword(
        resetToken,
        newPassword
      );

  // ----------------------------------------------------------
  // LOGOUT
  // ----------------------------------------------------------

  const logout =
    async () => {
      const oldUserId =
        user?.id;

      try {
        await authService.logout();
      } finally {
        clearUserCache(
          oldUserId
        );

        setLaboratoryUser(
          null
        );

        setUser(null);
      }
    };

  // ----------------------------------------------------------
  // DASHBOARD PATH
  // ----------------------------------------------------------

  const getDashboardPath =
    (roleInput) =>
      getRoleDashboardPath(
        roleInput ||
          user?.role
      );

  return (
    <AuthContext.Provider
      value={{
        user,
        role:
          user?.role ||
          null,

        loading,

        requestRegistrationOtp,
        verifyRegistrationOtp,

        loginWithPassword,

        requestFarmerLoginOtp,
        verifyFarmerLoginOtp,

        requestDealerLoginOtp,
        verifyDealerLoginOtp,

        updateProfile,

        requestPasswordResetOtp,
        verifyPasswordResetOtp,
        resetPassword,

        logout,

        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// ============================================================
// USE AUTH
// ============================================================

export const useAuth = () => {
  const context =
    useContext(
      AuthContext
    );

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider'
    );
  }

  return context;
};