const mysql = require("mysql2");
const axios = require("axios");
 const { v4: uuidv4 } = require('uuid');

const con = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "root1805",
    database: "msf_server"
});

con.connect((err) => {
    if (err) throw err;
    console.log("Connected!");

    getData();
});


function insertDepartments(name) {
  const id = uuidv4();
  const timestamp = new Date();
  let sql =
  `INSERT INTO department(id,name,created_at)
    VALUES(?,?,?)`;

  let res= con.query(sql,
  [id,name,timestamp],
  (err,result)=>{
      if(err)
          console.log(err);
      else
          console.log("Department Inserted");
  });
  return res;
  

}

function insertInventory(name, department_id) {
  const id= uuidv4();
  const timestamp = new Date();
  let sql=
  `INSERT INTO inventory(id,name,department_id,created_at)
  VALUES(?,?,?,?)`;

  let res= con.query(sql,
  [
      id,
      name,
      department_id,
      timestamp
  ],
  (err,result)=>{

      if(err)
          console.log(err);
      else
          console.log("Inventory Inserted");

  });
  return res;

}

function insertAddress(address, inventory_id){
  const id = uuidv4();
  const timestamp = new Date();
  let sql=
  `INSERT INTO address_store(id,enc_address,inventory_id,created_at)
  VALUES(?,?,?,?)`;

  let res = con.query(sql,
  [
      a.id,
      a.enc_address,
      a.inventory_id,
      a.created_at
  ],
  (err,result)=>{

      if(err)
          console.log(err);
      else
          console.log("Address Inserted");

  });
  return res;
}


function insertAddress(address, inventory_id){
  const id = uuidv4();
  const timestamp = new Date();
  let sql=
  `INSERT INTO address_store(id,enc_address,inventory_id,created_at)
  VALUES(?,?,?,?)`;

  let res = con.query(sql,
  [
      id,
      enc_address,
      inventory_id,
      timestamp
  ],
  (err,result)=>{

      if(err)
          console.log(err);
      else
          console.log("Address Inserted");

  });
  return res;
}

function getInventoryById(id, callback) {
  const sql = `SELECT * FROM inventory WHERE id = ?`;

  con.query(sql, [id], (err, result) => {
    if (err) {
      console.log(err);
      return callback(err, null);
    }
    // result is an array of rows; result[0] is the matching row (or undefined)
    callback(null, result[0]);
  });
}

function getDepartmentById(id, callback) {
  const sql = `SELECT * FROM department WHERE id = ?`;

  con.query(sql, [id], (err, result) => {
    if (err) {
      console.log(err);
      return callback(err, null);
    }
    // result is an array of rows; result[0] is the matching row (or undefined)
    callback(null, result[0]);
  });
}

function getAddressById(id, callback) {
  const sql = `SELECT * FROM address WHERE id = ?`;

  con.query(sql, [id], (err, result) => {
    if (err) {
      console.log(err);
      return callback(err, null);
    }
    // result is an array of rows; result[0] is the matching row (or undefined)
    callback(null, result[0]);
  });
}