"use client";
import { useBasket } from "../BasketContext";
import { useState, useMemo, useEffect } from "react";
import LoadingSpinner from "../LoadingSpinner";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
} from "@mui/material";

export default function BasketClient() {
  const path = "https://gnmc-dz.com/ecomm/";
  const { basket, removeFromBasket, setBasket, clearBasket } = useBasket();
  const [name, setName] = useState("");
  const [wilaya, setWilaya] = useState("");
  const [phone, setPhone] = useState("");
  // Track quantities for each product (by index)
  const [quantities, setQuantities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tarifs, setTarifs] = useState([]);
  const [livraison, setLivraison] = useState("");
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};

    if (!name.trim()) newErrors.name = "Name is required";
    if (!wilaya) newErrors.wilaya = "Please choose a wilaya";
    if (!phone.trim()) newErrors.phone = "Phone number required";
    else if (!numValidate(phone)) newErrors.phone = "Invalid phone number";

    if (!livraison && wilaya !== "")
      newErrors.livraison = "Choose a delivery method";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Sync quantities with basket length
  useEffect(() => {
    setQuantities((prev) => {
      if (basket.length !== prev.length) {
        return basket.map((_, i) => prev[i] || 1);
      }
      return prev;
    });
  }, [basket]);

  // Update quantity for a product
  const handleQuantityChange = (idx, value) => {
    const newQuantities = [...quantities];
    newQuantities[idx] = Math.max(1, Number(value));
    setQuantities(newQuantities);
  };

  // Calculate totals
  const totalItems = useMemo(
    () => quantities.reduce((sum, q) => sum + q, 0),
    [quantities, basket]
  );
  const totalPrice = basket.reduce(
    (sum, item, idx) => sum + Number(item.price) * (quantities[idx] || 1),
    0
  );
  const tarif =
    wilaya && livraison
      ? livraison === "Bureau"
        ? tarifs.find((e) => e.wilayaId == wilaya)?.stopDesk || 0
        : tarifs.find((e) => e.wilayaId == wilaya)?.pu || 0
      : 0;

  const total = totalPrice + tarif;

  const getTarifs = () => {
    axios
      .get("https://gnmc-dz.com/ecomm/tarifs")
      .then((res) => {
        setTarifs(res.data);
      })
      .catch((err) => {
        console.log(err);
      });
  };

  const addCommande = async (prod) => {
    if (
      basket.length === 0 ||
      loading ||
      !name ||
      !wilaya ||
      !numValidate(phone)
    ) {
      return { success: false, type: "client" };
    } else {
      try {
        await axios.post("https://gnmc-dz.com/ecomm/addCommande", {
          gamme: prod.gamme,
          nom: prod.nom,
          numTel: prod.numTel,
          adr: prod.adr,
          qte: prod.qte,
          livraison: livraison,
        });
        return { success: true };
      } catch (err) {
        return { success: false, type: "server" };
      } finally {
        setLoading(false);
      }
    }
  };

  const handleCheckout = async () => {
    setLoading(true);
    for (let i = 0; i < basket.length; i++) {
      const item = basket[i];
      const order = {
        gamme: item.gamme,
        nom: name,
        numTel: phone,
        adr: wilaya,
        qte: quantities[i] || 1,
      };
      const success = await addCommande(order);
      if (!success.success) {
        if (success.type === "client") {
          toast.error(`Please fill in all the fields`);
        } else {
          toast.error(`An error occurred while placing the order`);
        }
        setLoading(false);
        return;
      }
    }
    toast.success("Order placed successfully!", {
      position: "top-right",
      autoClose: 5000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
      progress: undefined,
    });
    setName("");
    setWilaya("");
    setPhone("");
    setQuantities([]);
    clearBasket();
    setLoading(false);
  };

  if (!basket) {
    return <LoadingSpinner />;
  }

  useEffect(() => {
    getTarifs();
  }, []);

  const handleChange = (e) => {
    let input = e.target.value;

    // Allow only digits
    input = input.replace(/\D/g, "");

    // Remove leading 0 only once
    if (input.startsWith("0")) {
      input = input.slice(1);
    }

    // Limit to 9 characters max
    if (input.length > 9) {
      input = input.slice(0, 9);
    }

    setPhone(input);
  };
  const numValidate = (num) => {
    let b = false;
    if (num[0] === "0") {
      if (num.length === 10) {
        b = true;
      }
    } else {
      if (num.length === 9) {
        b = true;
      }
    }
    return b;
  };

  useEffect(() => {
    validateForm();
  }, [name, phone, wilaya, livraison]);

  return (
    <div className="p-8 min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-100">
      <ToastContainer />
      <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-2xl p-8">
        <h1 className="text-4xl font-extrabold text-center text-blue-700 mb-8 tracking-tight drop-shadow-lg">
          🧺 Your Basket
        </h1>
        {basket.length > 0 && (
          <form className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            <div>
              <label className="block text-lg font-semibold text-blue-900 mb-2">
                Name
              </label>
              <input
                type="text"
                className="w-full px-4 py-3 rounded-lg border-2 border-blue-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-blue-900 font-medium bg-blue-50"
                placeholder="Your Name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  // recheck after user edits
                }}
              />
              {errors.name && (
                <p className="text-red-500 text-sm mt-1">{errors.name}</p>
              )}
            </div>
            <div>
              <label className="block text-lg font-semibold text-blue-900 mb-2">
                Wilaya
              </label>
              <select
                className="w-full px-4 py-3 rounded-lg border-2 border-blue-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-blue-900 font-medium bg-blue-50"
                value={wilaya}
                label="Choisir Gamme"
                onChange={(e) => {
                  setWilaya(e.target.value);
                }}
              >
                <option value="" disabled selected hidden>
                  Choisir Wilaya
                </option>
                {tarifs.map((e) => {
                  return (
                    <option key={e.wilayaId} value={e.wilayaId}>
                      <span style={{ color: "#cc0000" }}>{e.wilayaId}</span>,{" "}
                      {e.wilaya}
                    </option>
                  );
                })}
              </select>
              {errors.wilaya && (
                <p className="text-red-500 text-sm mt-1">{errors.wilaya}</p>
              )}
            </div>
            <div className="md:col-span-2">
              <label className="block text-lg font-semibold text-blue-900 mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                className="w-full px-4 py-3 rounded-lg border-2 border-blue-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-blue-900 font-medium bg-blue-50"
                placeholder="Your Phone Number"
                value={phone}
                onChange={handleChange}
              />
              {errors.phone && (
                <p className="text-red-500 text-sm mt-1">{errors.phone}</p>
              )}
            </div>
            <div className="md:col-span-2">
              <label className="block text-lg font-semibold text-blue-900 mb-2">
                Livraison
              </label>
              <FormControl disabled={wilaya === ""} className="w-full">
                <RadioGroup
                  className="text-blue-900"
                  value={livraison}
                  onChange={(e) => {
                    setLivraison(e.target.value);
                  }}
                  aria-labelledby="demo-radio-buttons-group-label"
                  defaultValue="female"
                  name="radio-buttons-group"
                  style={{
                    width: "100%",
                    display: "flex",
                    gap: "1rem",
                    justifyContent: "space-evenly",
                    flexDirection: "row",
                    alignItems: "center",
                    flexWrap: "wrap",
                    color: "#252525",
                  }}
                >
                  <FormControlLabel
                    value="Bureau"
                    label={
                      <span
                        style={{
                          color: livraison === "Bureau" ? "#3b82f6" : "#1e3a8a",
                          fontWeight: livraison === "Bureau" && "bold",
                        }}
                      >
                        Au Bureau
                      </span>
                    }
                    control={
                      <Radio
                        sx={{
                          color: "#1e3a8a", // color when not selected
                          "&.Mui-checked": { color: "#3b82f6" }, // color when selected
                        }}
                      />
                    }
                  />
                  <FormControlLabel
                    value="Domicile"
                    label={
                      <span
                        style={{
                          color:
                            livraison === "Domicile" ? "#3b82f6" : "#1e3a8a",
                          fontWeight: livraison === "Domicile" && "bold",
                        }}
                      >
                        À Domicile
                      </span>
                    }
                    control={
                      <Radio
                        sx={{
                          color: "#1e3a8a", // color when not selected
                          "&.Mui-checked": { color: "#3b82f6" }, // color when selected
                        }}
                      />
                    }
                  />
                </RadioGroup>
              </FormControl>
              {errors.livraison && (
                <p className="text-red-500 text-sm mt-1">{errors.livraison}</p>
              )}
            </div>
          </form>
        )}
        {basket.length === 0 ? (
          <div className="flex flex-col items-center gap-4">
            <p className="text-center text-gray-500 text-lg">
              Your basket is empty.
            </p>
            <a
              href="/produits"
              className="inline-block px-6 py-3 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 text-white font-bold shadow hover:from-blue-600 hover:to-purple-600 transition text-lg mt-2"
            >
              ← Return to Products
            </a>
          </div>
        ) : (
          <div>
            <ul className="divide-y divide-blue-100 mb-8">
              {basket.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between py-4 gap-4"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={item.image}
                      alt={item.gamme}
                      width={64}
                      height={64}
                      className="rounded-lg shadow-md border border-blue-100"
                    />
                    <div>
                      <div className="font-bold text-blue-700">
                        {item.gamme}
                      </div>
                      <div className="text-gray-500">{item.price} DZD</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      value={quantities[idx] || 1}
                      onChange={(e) =>
                        handleQuantityChange(idx, e.target.value)
                      }
                      className="text-black w-16 px-2 py-1 rounded border border-blue-200 text-center"
                    />
                    <button
                      onClick={() => removeFromBasket(idx)}
                      className="ml-2 px-3 py-1 rounded bg-red-100 text-red-600 font-bold hover:bg-red-200 transition"
                      aria-label="Remove from basket"
                    >
                      &times;
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex justify-between items-center mb-8">
              <div className="text-lg font-semibold text-blue-900">
                Total Items: {totalItems}
              </div>
              <div className="text-2xl font-extrabold text-blue-700">
                {total}
                DZD
              </div>
            </div>
            <button
              className="cursor-pointer w-full py-4 rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 text-white font-bold text-xl shadow hover:from-blue-600 hover:to-purple-600 transition"
              onClick={handleCheckout}
              disabled={loading}
            >
              {loading ? "Processing..." : "Checkout"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
