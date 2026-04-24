import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import InitiativeDetails from './pages/InitiativeDetails';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import AgriculturalProducts from './pages/AgriculturalProducts';
import AgriProductDetails from './pages/AgriProductDetails';
import { RequireAdmin, RequireAuth } from './auth/Guards';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/initiatives/:id" element={<InitiativeDetails />} />
        <Route path="/agri-products" element={<AgriculturalProducts />} />
        <Route path="/agri-products/:id" element={<AgriProductDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        />

        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminDashboard />
            </RequireAdmin>
          }
        />

        <Route path="*" element={<div className="card">الصفحة غير موجودة</div>} />
      </Routes>
    </Layout>
  );
}
