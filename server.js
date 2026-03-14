const express = require("express");
const cors = require("cors");
const fs = require("fs");

const app = express();

app.use(cors());
app.use(express.json());

// Serve frontend files like index.html
app.use(express.static(__dirname));

/*
-----------------------------------
Database Functions
-----------------------------------
*/

function readOrders() {
  const data = fs.readFileSync("orders.json");
  return JSON.parse(data);
}

function saveOrders(data) {
  fs.writeFileSync("orders.json", JSON.stringify(data, null, 2));
}

/*
-----------------------------------
Create Order
-----------------------------------
*/
app.post("/create-order", (req, res) => {

  const { buyer, seller, amount } = req.body;

  if (!buyer || !seller || !amount) {
    return res.status(400).json({
      message: "Buyer, seller and amount are required"
    });
  }

  const orders = readOrders();

  const order = {
    id: orders.length + 1,
    buyer,
    seller,
    amount,
    status: "CREATED",
    payment: null,
    createdAt: new Date()
  };

  orders.push(order);

  saveOrders(orders);

  res.json({
    message: "Order created successfully",
    order
  });

});

/*
-----------------------------------
Sandbox Payment Gateway Simulation
-----------------------------------
*/
function processSandboxPayment(amount) {

  return {
    paymentId: "sandbox_pay_" + Date.now(),
    gateway: "SandboxPaymentGateway",
    amount: amount,
    currency: "INR",
    status: "SUCCESS",
    paidAt: new Date()
  };

}

/*
-----------------------------------
Buyer Deposits Payment
-----------------------------------
*/
app.post("/deposit/:id", (req, res) => {

  const orders = readOrders();

  const order = orders.find(o => o.id == req.params.id);

  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  if (order.status !== "CREATED") {
    return res.status(400).json({
      message: "Payment already deposited or invalid order state"
    });
  }

  const payment = processSandboxPayment(order.amount);

  order.payment = payment;
  order.status = "ESCROW";

  saveOrders(orders);

  res.json({
    message: "Payment deposited into escrow",
    payment,
    order
  });

});

/*
-----------------------------------
View All Orders
-----------------------------------
*/
app.get("/orders", (req, res) => {

  const orders = readOrders();

  res.json({
    totalOrders: orders.length,
    orders
  });

});

/*
-----------------------------------
Seller Marks Task Completed
-----------------------------------
*/
app.post("/complete/:id", (req, res) => {

  const orders = readOrders();

  const order = orders.find(o => o.id == req.params.id);

  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  if (order.status !== "ESCROW") {
    return res.status(400).json({
      message: "Task can only be completed after payment is in escrow"
    });
  }

  order.status = "COMPLETED";

  saveOrders(orders);

  res.json({
    message: "Seller marked task as completed",
    order
  });

});

/*
-----------------------------------
Buyer Confirms Completion
-----------------------------------
*/
app.post("/release/:id", (req, res) => {

  const orders = readOrders();

  const order = orders.find(o => o.id == req.params.id);

  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  if (order.status !== "COMPLETED") {
    return res.status(400).json({
      message: "Payment can only be released after completion"
    });
  }

  order.status = "RELEASED";

  saveOrders(orders);

  res.json({
    message: "Escrow released payment to seller",
    order
  });

});

/*
-----------------------------------
Start Server
-----------------------------------
*/
app.listen(3000, () => {
  console.log("Escrow Payment Platform running on port 3000");
});