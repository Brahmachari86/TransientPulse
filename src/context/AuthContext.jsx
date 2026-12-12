import { createContext, useContext, useState } from "react";
import { loginUser, logoutUser } from "../services/authService";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

    // Load saved user when application starts
    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem("user");
        return savedUser ? JSON.parse(savedUser) : null;
    });

    // Load saved JWT token
    const [token, setToken] = useState(() => {
        return localStorage.getItem("token");
    });

    // Login
    const login = async (loginData) => {

        const response = await loginUser(loginData);

        const data = response?.data?.token
            ? response.data
            : response?.data?.data ?? response?.data ?? response;

        if (!data?.token) {
            throw new Error("JWT token was not returned by the server.");
        }

        // Prepare user information
        const userData = {
            userId: data.userId,
            name: data.name,
            email: data.email,
            role: data.role
        };

        // Update React state
        setToken(data.token);
        setUser(userData);

        // Save in Local Storage
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(userData));

        return data;
    };

    // Logout
    const logout = () => {

        logoutUser();

        setToken(null);
        setUser(null);
    };

    // Authentication status
    const isAuthenticated = Boolean(token);

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                login,
                logout,
                isAuthenticated
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

// Custom hook
export const useAuth = () => {
    return useContext(AuthContext);
};