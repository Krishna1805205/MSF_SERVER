const express = require("express");
const cors = require("cors");
const { exec } = require("child_process");
const path = require("path"); 
const net = require('net');
const app = express();
const ping = require('ping');


app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));


async function pingHandler(ip) {
    
}

app.post("/check-status", async (req, res) => {

    const devices = req.body.devices;
    const results = [];

    const pingDevice = (device) => {
        return new Promise((resolve) => {

            const ip = device.ip;
            const isValid = net.isIP(ip);
            if(isValid==0){
                resolve({
                        department: device.department,
                        inventory: device.inventory,
                        ip: ip,
                        status: "REQUEST NOT VALID"
                    });
                console.log("request is not valid");
                return;
            }
            // exec(`ping -n 1 ${ip}`, (error, stdout) => {
            //     console.log(stdout);
            //     if (error) {
            //         resolve({
            //             department: device.department,
            //             inventory: device.inventory,
            //             ip: ip,
            //             status: "NOT OK"
            //         });
            //     } else {
            //         resolve({
            //             department: device.department,
            //             inventory: device.inventory,
            //             ip: ip,
            //             status: "OK"
            //         });
            //     }

            // });
            ping.promise.probe(ip, {
                timeout: 10, // Timeout in seconds
            }).then(res=>{
                if (res.alive) {
                    console.log(`Host is active! Latency: ${res.time}ms`);
                    resolve({
                            department: device.department,
                            inventory: device.inventory,
                            ip: ip,
                            status: "OK"
                        });
                } else {
                    console.log('Host is unreachable.');
                    resolve({
                            department: device.department,
                            inventory: device.inventory,
                            ip: ip,
                            status: "NOT OK"
                        });
                }
            });

        });
    };

    for (const device of devices) {
        const result = await pingDevice(device);
        results.push(result);
    }

    res.json(results);

});

app.listen(3000, () => {
    console.log("Server Running on http://localhost:3000");
});