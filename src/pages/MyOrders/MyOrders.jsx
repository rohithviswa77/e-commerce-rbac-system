import React, { useEffect, useState } from 'react';
import { db } from '../../firebase/firebaseConfig';
import { collection, query, where, getDocs, orderBy, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import './MyOrders.css';

const MyOrders = () => {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchMyOrders = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Must match EXACT field name "userId" from your database
      const q = query(
        collection(db, "orders"),
        where("userId", "==", user.uid),
        orderBy("date", "desc")
      );

      const querySnapshot = await getDocs(q);
      const ordersData = querySnapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      }));
      
      setOrders(ordersData);
    } catch (error) {
      console.error("Firestore Query Error:", error);
      // NOTE: Ensure your Firebase index is "Enabled" for this to work
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { 
    if (!authLoading) fetchMyOrders(); 
  }, [user, authLoading]);

  const handleCancelOrder = async (orderId) => {
    if (window.confirm("Permanently cancel this order?")) {
      try {
        await deleteDoc(doc(db, "orders", orderId));
        toast.success("Order removed successfully");
        fetchMyOrders();
      } catch (error) { 
        toast.error("Error cancelling order"); 
      }
    }
  };

  const handleReturnOrder = async (orderId) => {
    if (window.confirm("Request a return for this item?")) {
      try {
        // Updates status to 'Return Requested' to match Admin panel
        await updateDoc(doc(db, "orders", orderId), { 
          status: 'Return Requested' 
        });
        toast.success("Return request sent to Admin");
        fetchMyOrders();
      } catch (error) { 
        toast.error("Error updating status"); 
      }
    }
  };

  if (authLoading || loading) return <div className="loading">Loading history...</div>;

  return (
    <div className="orders-container">
      <h1>Purchase History</h1>
      {orders.length === 0 ? (
        <div className="no-orders-msg">
           <p>No orders yet.</p>
           <p className="debug-note" style={{fontSize: '0.8rem', color: '#aaa'}}>
             Search ID: {user.uid}
           </p>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <div key={order.id} className="order-card">
              <div className="order-header">
                <span className="order-id">ORDER #{order.id.slice(-6).toUpperCase()}</span>
                <span className="order-date">
                  {order.date?.toDate ? order.date.toDate().toLocaleDateString() : "Date N/A"}
                </span>
                <span className={`status-badge status-${order.status?.toLowerCase().replace(/\s/g, '-')}`}>
                  {order.status || 'pending'}
                </span>
              </div>
              
              <div className="order-body">
                {order.items?.map((item, i) => (
                  <div key={i} className="item-row">
                    <div className="item-details">
                      <strong>{item.title}</strong>
                      <span className="item-meta">Size: {item.size}</span>
                    </div>
                    <span className="item-price">₹{item.price}</span>
                  </div>
                ))}
              </div>

              <div className="order-footer">
                <div className="price-summary">
                  <span className="total-label">Paid Amount:</span>
                  <h3 className="total-price">₹{order.totalAmount}</h3>
                </div>
                <div className="order-actions">
                  {/* Cancel: Visible only if 'pending' */}
                  {order.status?.toLowerCase() === 'pending' && (
                    <button className="btn-cancel" onClick={() => handleCancelOrder(order.id)}>
                      Cancel Order
                    </button>
                  )}
                  {/* Return: Visible only if 'delivered' */}
                  {order.status?.toLowerCase() === 'delivered' && (
                    <button className="btn-return" onClick={() => handleReturnOrder(order.id)}>
                      Return Item
                    </button>
                  )}
                  {/* Status notes for in-between states */}
                  {order.status?.toLowerCase() === 'shipped' && (
                    <span className="status-note">On the way!</span>
                  )}
                  {order.status?.toLowerCase() === 'return requested' && (
                    <span className="status-note">Return pending...</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyOrders;