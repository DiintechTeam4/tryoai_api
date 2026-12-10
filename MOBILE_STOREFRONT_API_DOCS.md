# TryoAI Mobile Storefront & Cross-Client Store API Docs

**Base URL:** `https://tryoaiapi.diintech.com`  
**Auth Header (All Endpoints):**
```http
Authorization: Bearer <user_jwt_token>
Content-Type: application/json
```
*(Logged-in mobile app customer token issued under `CLI471556OO3R` with `role: "user"`.)*

---

## 1. Fetch Store / Brand Accounts List

App launch (`BottomBarScreen`) par `CLI411801IJDQ` ke store/brand accounts fetch karne ke liye:

- **Existing Endpoint (Now Fixed for `role: "user"`):**  
  `GET /api/client/CLI411801IJDQ/users`
- **Dedicated Storefront Endpoint (Recommended Alias, Same Contract):**  
  `GET /api/client/CLI411801IJDQ/stores`

### Optional Query Parameters
| Param | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `page` | number | `1` | Page number for pagination |
| `limit` | number | *(all)* | Items per page (e.g. `10`, `20`). Omit to get all stores |

### Real Response (`200 OK`)
*(When called with `role: "user"`, sensitive fields like `email`, `mobileNo`, `password`, `otpCode` are stripped — only public store metadata is returned.)*

```json
{
  "success": true,
  "count": 5,
  "total": 5,
  "page": 1,
  "pages": 1,
  "users": [
    {
      "_id": "6a7c6ded04400f30abb6f3de",
      "name": "manoj",
      "clientId": "CLI411801IJDQ",
      "clientRef": "6a2168cb55a6810c302ffa0e",
      "profileImage": "https://pub-752c3c17e61c489aaa444f8f7365738a.r2.dev/profile-images/CLI411801IJDQ/c30b7a0b-c80a-481d-8704-e84a8ba1fc94.jpg",
      "area": "sector 2",
      "brandLogo": "https://pub-752c3c17e61c489aaa444f8f7365738a.r2.dev/profile-images/CLI411801IJDQ/c30b7a0b-c80a-481d-8704-e84a8ba1fc94.jpg",
      "brandName": "nothim",
      "city": "noida",
      "location": "noida",
      "pincode": "110096",
      "storeName": "myfirst store",
      "type": "Individual"
    }
  ]
}
```

---

## 2. Fetch Store Products (with `storeUserId` Cross-Client Filter)

Selected store ka `_id` pass karke products fetch karne ke liye:

- **Endpoint:**  
  `GET /api/store/CLI471556OO3R/items?storeUserId=<_id>`

### Query Parameters
| Param | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `storeUserId` | string (ObjectId) | No | Store user's `_id` from Endpoint #1 (e.g. `6a7c6ded04400f30abb6f3de`). Resolves to that store's `clientId` (`CLI411801IJDQ`) |
| `page` | number | No | Page number (default `1`) |
| `limit` | number | No | Items per page (default `10`) |
| `search` | string | No | Search by `name`, `brand`, or `description` |
| `category` | string | No | Filter by category |
| `subcategory` | string | No | Filter by subcategory |
| `type` | string | No | Filter by garment type |
| `stockStatus` | string | No | `in_stock`, `out_of_stock`, `limited` |
| `isNewArrival` | boolean | No | `true` or `false` (for New Arrivals screen) |
| `minPrice` / `maxPrice` | number | No | Price range filter |
| `sortBy` / `sortOrder` | string | No | Default `createdAt` / `desc` |

### Real Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "_id": "6a339c8022fa5c6f6d50a307",
      "clientId": "CLI411801IJDQ",
      "brand": "brand",
      "category": "Men",
      "subcategory": "Shirts",
      "type": "Top",
      "name": "vxbx",
      "description": "...",
      "images": [
        {
          "key": "store/CLI411801IJDQ/...",
          "url": "https://pub-752c3c17e61c489aaa444f8f7365738a.r2.dev/store/CLI411801IJDQ/..."
        }
      ],
      "price": 4000,
      "originalPrice": 5000,
      "discountPercent": 20,
      "sizes": ["M", "L"],
      "stockStatus": "in_stock",
      "stockQuantity": 10,
      "visibility": "public",
      "disabled": false,
      "isNewArrival": false,
      "tags": []
    }
  ],
  "pagination": {
    "total": 9,
    "page": 1,
    "limit": 10,
    "pages": 1
  }
}
```

### Store Metadata (Optional — Categories / Subcategories / Types)
- **Endpoint:** `GET /api/store/CLI471556OO3R/metadata?storeUserId=<_id>`
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "categories": ["Men", "Women"],
    "subcategories": ["Shirts", "Kurtas"],
    "types": ["Top", "Full"]
  }
}
```

---

## 3. Virtual Try-On Generation (Cross-Client Product Supported)

Selected store product (`_id`) par Try-On generate karne ke liye:

- **Endpoint:** `POST /api/clients/CLI471556OO3R/generation/image`

### Request Body
```json
{
  "productId": "6a339c8022fa5c6f6d50a307",
  "modelId": "<user_uploaded_model_id_or_fashion_model_id>",
  "type": "image"
}
```
*(Note: `personImageUrl` bhi optional fallback ke taur par bhej sakte hain agar `modelId` nahi hai.)*

### Response (`200 OK`)
```json
{
  "success": true,
  "message": "Generation started",
  "data": {
    "orderId": "<lightx_order_id>",
    "status": "processing",
    "recordId": "<generated_image_mongo_id>"
  }
}
```

### Poll Status
- **Endpoint:** `GET /api/clients/CLI471556OO3R/generation/status/<orderId>`
- **Response (`200 OK` when done):**
```json
{
  "success": true,
  "status": "completed",
  "url": "https://pub-752c3c17e61c489aaa444f8f7365738a.r2.dev/clients/CLI471556OO3R/generated/..."
}
```

---

## 4. Admin / Product Creation Note (`storeUserId` & `userId`)
- `POST /api/store/:clientId/items` aur `PUT /api/store/:clientId/items/:id` ab `storeUserId` aur `userId` dono accept karte hain (ek bhejne par doosra bhi automatically sync ho jata hai).
- `GET /api/store/CLI471556OO3R/items?storeUserId=<_id>` aur `GET /api/store/CLI471556OO3R/metadata?storeUserId=<_id>` ab **strictly** us store user ke products (`storeUserId` ya `userId` match karke) return karte hain — agar kisi store ke paas 0 products hain toh `data: []` return hoga.
