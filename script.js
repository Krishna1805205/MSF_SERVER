function addMore(){

    let container = document.getElementById("selectionContainer");

    let row = document.createElement("div");

    row.className = "selection-row";

    row.innerHTML = `

        <select name="department[]">
            <option>Select Department</option>
            <option>ITC</option>
            <option>HRD</option>
            <option>ADMIN</option>
            <option>CAD</option>
            <option>SAFETY</option>
        </select>

        <select name="inventory[]">
            <option>Select Inventory</option>
            <option>Printer</option>
            <option>Laptop</option>
            <option>Desktop</option>
            <option>Scanner</option>
            <option>Server</option>
        </select>

        <select name="ip[]">
            <option>Select IP Address</option>
            <option>192.168.1.10</option>
            <option>192.168.1.20</option>
            <option>192.168.1.30</option>
            <option>192.168.1.40</option>
        </select>

    `;

    container.appendChild(row);

}
async function checkStatus() {

    const rows = document.querySelectorAll(".selection-row");

    let devices = [];

    rows.forEach(row => {

        const selects = row.querySelectorAll("select");

        devices.push({

            department: selects[0].value,
            inventory: selects[1].value,
            ip: selects[2].value

        });

    });

    const response = await fetch("http://localhost:3000/check-status", {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({ devices })

    });

    const data = await response.json();

    let html = "";

    data.forEach(device => {

        html += `
        <tr>
            <td>${device.department}</td>
            <td>${device.inventory}</td>
            <td>${device.ip}</td>
            <td>${device.status}</td>
        </tr>
        `;

    });

    document.getElementById("resultBody").innerHTML = html;

}