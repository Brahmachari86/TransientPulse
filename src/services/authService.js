import api from "./api";

// Register user
export const registerUser = async (userData) => {
    const response = await api.post("/auth/register", userData);
    return response.data;
};

// Login user
export const loginUser = async (loginData) => {
    const response = await api.post("/auth/login", loginData);

    // Support both direct responses and ApiResponse wrappers
    const result = response.data;
    const authData = result.data ?? result;

    // Check whether JWT token exists
    if (!authData.token) {
        throw new Error("Login successful, but JWT token was not received");
    }

    // Store JWT token
    localStorage.setItem("token", authData.token);

    // Store user details
    const user = {
        userId: authData.userId,
        name: authData.name,
        email: authData.email,
        role: authData.role
    };

    localStorage.setItem("user", JSON.stringify(user));

    return result;
};

// Logout user
export const logoutUser = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
};