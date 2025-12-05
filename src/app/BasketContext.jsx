"use client";
import { createContext, useContext, useState, useEffect } from "react";

const BasketContext = createContext();

export function BasketProvider({ children }) {
  const [basket, setBasket] = useState([]);

  // Load basket from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem("basketNGen");
    if (stored) setBasket(JSON.parse(stored));
  }, []);

  // Save basket to localStorage on change
  useEffect(() => {
    localStorage.setItem("basketNGen", JSON.stringify(basket));
  }, [basket]);

  const addToBasket = (product) => {
    setBasket((prev) => [...prev, product]);
  };

  const removeFromBasket = (id) => {
    setBasket((prev) => prev.filter((item, idx) => idx !== id));
  };

  const clearBasket = () => {
    setBasket([]);
    localStorage.removeItem("basketNGen"); // Clear the localStorage
  };

  return (
    <BasketContext.Provider
      value={{ basket, addToBasket, removeFromBasket, clearBasket }}
    >
      {children}
    </BasketContext.Provider>
  );
}

export function useBasket() {
  return useContext(BasketContext);
}
