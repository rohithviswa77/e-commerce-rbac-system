import React, { useState, useEffect } from 'react';
import { db } from '../../firebase/firebaseConfig';
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { toast } from 'react-toastify'; // Ensure you have react-toastify installed
import './AdminDashboard.css';

const AdminDashboard = () => {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  
  // NEW: Filter state for inventory
  const [inventoryFilter, setInventoryFilter] = useState('All');

  const categoryOptions = {
    Men: ['T-Shirt', 'Shirt', 'Pant', 'Jeans', 'Formal Wear'],
    Women: ['Tops', 'Kurtas', 'Saree', 'Pant', 'Skirts'],
    Kids: ['T-Shirt', 'Shorts', 'Frock', 'Shirt', 'Pant', 'Toys']
  };

  const [formData, setFormData] = useState({ 
    id: '', title: '', price: '', imageUrl: '', gender: 'Men', category: 'T-Shirt' 
  });

  const fetchData = async () => {
    try {
      const productData = await getDocs(collection(db, "products"));
      setProducts(productData.docs.map(doc => ({ ...doc.data(), id: doc.id })));

      const orderData = await getDocs(collection(db, "orders"));
      setOrders(orderData.docs.map(doc => ({ ...doc.data(), id: doc.id })));
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // SORTING LOGIC: Alphabetical sort by title
  const sortedProducts = [...products].sort((a, b) => a.title.localeCompare(b.title));

  // FILTERING LOGIC: Filter by gender
  const filteredInventory = inventoryFilter === 'All' 
    ? sortedProducts 
    : sortedProducts.filter(p => p.gender === inventoryFilter);

  const handleGenderChange = (e) => {
    const selectedGender = e.target.value;
    setFormData({
      ...formData,
      gender: selectedGender,
      category: categoryOptions[selectedGender][0]
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const productPayload = {
        title: formData.title,
        price: Number(formData.price),
        imageUrl: formData.imageUrl,
        gender: formData.gender,
        category: formData.category
      };

      if (isEditing) {
        await updateDoc(doc(db, "products", formData.id), productPayload);
        setIsEditing(false);
        toast.success("Product updated successfully");
      } else {
        await addDoc(collection(db, "products"), { ...productPayload, createdAt: new Date() });
        toast.success("Product added successfully");
      }
      setFormData({ id: '', title: '', price: '', imageUrl: '', gender: 'Men', category: 'T-Shirt' });
      fetchData();
    } catch (error) { toast.error("Error: " + error.message); }
  };

  const handleDeleteProduct = async (id) => {
    if(window.confirm("Delete this product from inventory?")) {
      try {
        await deleteDoc(doc(db, "products", id));
        toast.success("Product removed");
        fetchData();
      } catch (error) { toast.error(error.message); }
    }
  };

  const updateStatus = async (orderId, newStatus) => {
    try {
      await updateDoc(doc(db, "orders", orderId), { status: newStatus });
      toast.success(`Order marked as ${newStatus}`);
      fetchData(); 
    } catch (error) { toast.error(error.message); }
  };

  // NEW: Delete Order Function
  const handleDeleteOrder = async (orderId) => {
    if (window.confirm("Permanently delete this order record? This cannot be undone.")) {
      try {
        await deleteDoc(doc(db, "orders", orderId));
        toast.success("Order record deleted");
        fetchData();
      } catch (error) { toast.error("Error deleting order: " + error.message); }
    }
  };

  return (
    <div className="admin-container">
      <h1>Admin Dashboard</h1>
      
      <section className="admin-form-section">
        <h2>{isEditing ? "Edit Item" : "Add New Item"}</h2>
        <form onSubmit={handleSubmit} className="admin-form">
          <input className="full-width" type="text" placeholder="Product Title" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
          <input type="number" placeholder="Price (₹)" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} required />
          <input type="text" placeholder="Image URL" value={formData.imageUrl} onChange={e => setFormData({...formData, imageUrl: e.target.value})} required />
          
          <select value={formData.gender} onChange={handleGenderChange}>
            <option value="Men">Men</option>
            <option value="Women">Women</option>
            <option value="Kids">Kids</option>
          </select>

          <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
            {categoryOptions[formData.gender].map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <button type="submit">{isEditing ? "Update Product" : "Add Product"}</button>
        </form>
      </section>

      {/* Inventory Section */}
      <div className="admin-table-container">
        <div className="table-header-flex">
          <h3>Inventory ({filteredInventory.length})</h3>
          <select 
            className="inventory-filter-select"
            value={inventoryFilter} 
            onChange={(e) => setInventoryFilter(e.target.value)}
          >
            <option value="All">All Genders</option>
            <option value="Men">Men</option>
            <option value="Women">Women</option>
            <option value="Kids">Kids</option>
          </select>
        </div>

        <div className="table-scroll-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>Product Details</th>
                <th>Price</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredInventory.map(p => (
                <tr key={p.id}>
                  <td><img src={p.imageUrl} alt={p.title} width="40" height="50" style={{objectFit: 'cover', borderRadius: '4px'}} /></td>
                  <td>
                    <strong>{p.title}</strong><br/>
                    <span className="p-meta">{p.gender} • {p.category}</span>
                  </td>
                  <td>₹{p.price}</td>
                  <td>
                    <button className="edit-btn" onClick={() => {setFormData(p); setIsEditing(true); window.scrollTo(0,0);}}>Edit</button>
                    <button className="delete-btn" onClick={() => handleDeleteProduct(p.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Orders Section */}
      <div className="admin-table-container">
        <h3>Customer Orders ({orders.length})</h3>
        <div className="table-scroll-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Order Items</th>
                  <th>Shipping Details</th>
                  <th>Total</th>
                  <th>Status & Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order.id}>
                    <td>{order.userEmail}</td>
                    <td>
                      {order.items?.map((item, i) => (
                        <div key={i} style={{fontSize: '0.8rem'}}>• {item.title} ({item.size})</div>
                      ))}
                    </td>
                    <td className="shipping-info-cell">
                      {order.shippingDetails ? (
                        <>
                          <strong>{order.shippingDetails.fullName}</strong><br/>
                          {order.shippingDetails.city}, {order.shippingDetails.district}<br/>
                          Ph: {order.shippingDetails.phoneNumber}
                        </>
                      ) : <span>{order.address}</span>}
                    </td>
                    <td>₹{order.totalAmount}</td>
                    <td>
                      <select 
                        className="status-select" 
                        value={order.status} 
                        onChange={(e) => updateStatus(order.id, e.target.value)}
                        style={{ marginBottom: '8px', display: 'block', width: '100%' }}
                      >
                        <option value="pending">Pending</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="Return Requested">Return Requested</option>
                        <option value="returned">Returned</option>
                      </select>
                      <button 
                        className="delete-btn" 
                        onClick={() => handleDeleteOrder(order.id)}
                        style={{ width: '100%', padding: '5px' }}
                      >
                        Remove Order
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;