import React, { useState, useEffect } from 'react';
import { db, auth } from '../../firebase/firebaseConfig';
import { collection, query, where, getDocs, deleteDoc, doc, addDoc, serverTimestamp } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import './cart.css';

const Cart = () => {
  const [cartItems, setCartItems] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [shippingInfo, setShippingInfo] = useState({
    fullName: '', houseDetails: '', streetName: '', city: '', district: '', pincode: '', phoneNumber: ''
  });

  const fetchCartItems = async () => {
    // Standard UID-based fetch for the user's personal cart
    if (!auth.currentUser) return;
    try {
      const q = query(collection(db, "cart"), where("userId", "==", auth.currentUser.uid));
      const querySnapshot = await getDocs(q);
      setCartItems(querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })));
    } catch (error) {
      console.error("Error fetching cart:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCartItems(); }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setShippingInfo({ ...shippingInfo, [name]: value });
  };

  const totalPrice = cartItems.reduce((sum, item) => sum + Number(item.price), 0);

  const handleRemove = async (itemId) => {
    try {
      await deleteDoc(doc(db, "cart", itemId));
      setCartItems(cartItems.filter(item => item.id !== itemId));
      toast.success("Item removed from cart");
    } catch (error) {
      toast.error("Error removing item: " + error.message);
    }
  };

  const handleCheckout = async () => {
    const { fullName, houseDetails, streetName, city, district, pincode, phoneNumber } = shippingInfo;
    
    if (!fullName || !houseDetails || !streetName || !city || !district || !pincode || !phoneNumber) {
      return toast.warn("Please fill in all shipping details");
    }
    
    if (cartItems.length === 0) return toast.warn("Cart is empty");

    try {
      // SUCCESSFUL ORDER DATA STRUCTURE
      await addDoc(collection(db, "orders"), {
        // Securely link the order to the current UID for the MyOrders fetch
        userId: auth.currentUser.uid, 
        userEmail: auth.currentUser.email,
        items: cartItems,
        totalAmount: totalPrice,
        shippingDetails: shippingInfo, 
        paymentType: paymentMethod,
        status: "pending",
        // serverTimestamp ensures correct ordering in Purchase History
        date: serverTimestamp() 
      });

      // Clear the cloud cart documents one by one
      for (const item of cartItems) {
        await deleteDoc(doc(db, "cart", item.id));
      }

      toast.success("Order Placed Successfully!");
      // Redirect to the Purchase History page
      navigate('/my-orders'); 
    } catch (err) {
      toast.error("Checkout Error: " + err.message);
    }
  };

  if (loading) return <div className="loading">Loading cart...</div>;

  return (
    <div className="cart-page">
      <h1>Your Shopping Cart</h1>
      <div className="cart-items-list">
        {cartItems.length === 0 ? (
          <p className="empty-msg">Your cart is empty.</p>
        ) : (
          cartItems.map((item) => (
            <div key={item.id} className="cart-item-row">
              <div className="cart-item-info">
                <strong>{item.title}</strong>
                <span>Size: {item.size} — ₹{item.price}</span>
              </div>
              <button className="remove-btn" onClick={() => handleRemove(item.id)}>Remove</button>
            </div>
          ))
        )}
      </div>

      <div className="total-section">
        <strong>Total Price: ₹{totalPrice}</strong>
      </div>

      <div className="shipping-container">
        <h4>Shipping Information</h4>
        <div className="form-grid">
          <input type="text" name="fullName" value={shippingInfo.fullName} onChange={handleInputChange} placeholder="Full Name" />
          <input type="text" name="houseDetails" value={shippingInfo.houseDetails} onChange={handleInputChange} placeholder="House details" />
          <input type="text" name="streetName" value={shippingInfo.streetName} onChange={handleInputChange} placeholder="Street" />
          <input type="text" name="city" value={shippingInfo.city} onChange={handleInputChange} placeholder="City" />
          <input type="text" name="district" value={shippingInfo.district} onChange={handleInputChange} placeholder="District" />
          <input type="text" name="pincode" value={shippingInfo.pincode} onChange={handleInputChange} placeholder="Pincode" />
          <input type="text" name="phoneNumber" value={shippingInfo.phoneNumber} onChange={handleInputChange} placeholder="Mobile" />
          
          <div className="payment-select">
            <label>Payment Method:</label>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value="COD">Cash on Delivery</option>
              <option value="Card">Card</option>
            </select>
          </div>
        </div>
        <button className="checkout-btn" onClick={handleCheckout}>Finalize Order</button>
      </div>
    </div>
  );
};

export default Cart;