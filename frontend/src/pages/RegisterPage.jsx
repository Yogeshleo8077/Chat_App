// src/pages/RegisterPage.jsx
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerApi } from "../api/authApi";
import AuthForm from "../components/AuthForm";
import { useAuth } from "../context/AuthContext";

const RegisterPage = () => {
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async ({ name, email, password }) => {
    try {
      setLoading(true);
      const res = await registerApi({ name, email, password });
      // res.data = { token, user }
      login(res.data); // directly log them in
      navigate("/chat");
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthForm mode="register" onSubmit={handleRegister} loading={loading} />
      <p style={{ textAlign: "center" }}>
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </>
  );
};

export default RegisterPage;
