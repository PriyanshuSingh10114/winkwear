import './AddProduct.css'
import upload_area from '../../Assets/upload_area.svg'
import { useState } from 'react';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

const AddProduct = () => {

    const [image, setImage] = useState(false);
    const [productDetails, setProductDetails] = useState({
        name: '',
        images:'',
        old_price:'',
        new_price: '',
        category:'men' 
    });

    const imageHandler = (e) => {
            setImage(e.target.files[0]);
    }

    const changeHandler = (e) => {
        setProductDetails({...productDetails, [e.target.name]: e.target.value });
    }

    const Add_Product = async()=>{
        console.log(productDetails);
        let responseData;
        let product=productDetails;

        let formData=new FormData();
        formData.append('product', image);

        const headers = { Accept: 'application/json' };
        const adminToken = sessionStorage.getItem('auth-token') || localStorage.getItem('auth-token');
        const adminKey = sessionStorage.getItem('admin-api-key') || localStorage.getItem('admin-api-key');
        if (adminToken) headers['auth-token'] = adminToken;
        if (adminKey) headers['x-admin-api-key'] = adminKey;

        await fetch(`${API_BASE_URL}/api/products/upload`,{
            method: 'POST',
            headers,
            body: formData
        }).then((resp)=>resp.json()).then((data)=>{responseData=data});

        if(responseData?.success){
            product.images=responseData.imageUrl;
            await fetch(`${API_BASE_URL}/addproduct`,{
                method: 'POST',
                headers: {
                    ...headers,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(product)
            }).then((resp)=>resp.json()).then((data)=>{
                data.success ? alert('Product Added Successfully') : alert(data.message || 'Something went wrong');
            })
        }
    }

  return (
    <div className='add-product'>

        <div className="addproduct-itemfield">
            <p>Product Title</p>
            <input value={productDetails.name} onChange={changeHandler} type="text" name='name' placeholder='Type Here' />
        </div>

        <div className="addproduct-price">
            <div className="addproduct-itemfield">
                <p>Price</p>
                <input value={productDetails.old_price} onChange={changeHandler} type="text" name='old_price' placeholder='Type Here' />  
            </div>
            <div className="addproduct-itemfield">
                <p>Offer Price</p>
                <input value={productDetails.new_price} onChange={changeHandler} type="text" name='new_price' placeholder='Type Here' />  
            </div>
        </div>

        <div className="addproduct-itemfield">
            <div className="addproduct-itemfield">
            <p>Product Category</p>
            <select value={productDetails.category} onChange={changeHandler} name="category" id="" className='add-product-selector'>
                <option value="men">Men</option>
                <option value="women">Women</option>
                <option value="kids">Kids</option>
            </select>
            <div className="addproduct-itemfield">
                <label htmlFor="file-input">
                    <img src={image?URL.createObjectURL(image):upload_area} className="addproduct-thumbnail-img" alt="" />
                </label>
                <input onChange={imageHandler} type="file" name='image' id='file-input' hidden/>
            </div>
            <button onClick={()=>{Add_Product()}} className='addproduct-btn'>ADD</button> 
            </div>
        </div>
    </div>
  )
}

export default AddProduct