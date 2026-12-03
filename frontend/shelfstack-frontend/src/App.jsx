import React from "react";

import "./App.css";
import Dashboard from "./pages/Dashboard/Dashboard";
import { Routes, Route } from "react-router";
import UserLayout from "./pages/UserLayout/UserLayout";
import BookPage from "./pages/Book/BookPage";
import MyLoans from "./pages/MyLoans/MyLoans";
import MyReservation from "./pages/MyReservation/MyReservation";
import MyFine from "./pages/Myfine/MyFine";
import Subscription from "./pages/Subscription/Subscription";
import Wishlist from "./pages/Wishlist/Wishlist";
import MyProfile from "./pages/MyProfile/MyProfile";
import Settings from "./pages/Settings/Settings";
import Home from "./pages/Home/Home";
import AuthPage from "./pages/Auth/AuthPage";
import RequireAuth from "./pages/Auth/RequireAuth";
import BookDetails from "./pages/BookDetails/BookDetails";
import PaymentSuccess from "./pages/Subscription/PaymentSuccess";
import RequireAdmin from "./pages/Auth/RequireAdmin";
import AdminLayout from "./pages/Admin/AdminLayout/AdminLayout";
import AdminDashboard from "./pages/Admin/Dashboard/AdminDashboard";
import AdminBooks from "./pages/Admin/Books/AdminBooks";
import AdminLoans from "./pages/Admin/Loans/AdminLoans";
import AdminReservations from "./pages/Admin/Reservations/AdminReservations";
import AdminUsers from "./pages/Admin/Users/AdminUsers";
function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage />} />
        <Route path="/books/:bookId" element={<BookDetails />} />
        <Route
          path="/payment-success/:paymentId"
          element={
            <RequireAuth>
              <PaymentSuccess />
            </RequireAuth>
          }
        />
        {/* library routes */}
        <Route element={<RequireAuth><UserLayout /></RequireAuth>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/books" element={<BookPage />} />
          <Route path="/my-loans" element={<MyLoans />} />
          <Route path="/my-reservations" element={<MyReservation />} />
          <Route path="/my-fines" element={<MyFine />} />
          <Route path="/subscriptions" element={<Subscription />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/profile" element={<MyProfile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/books" element={<AdminBooks />} />
          <Route path="/admin/loans" element={<AdminLoans />} />
          <Route path="/admin/reservations" element={<AdminReservations />} />
          <Route path="/admin/users" element={<AdminUsers />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;
