
// Migration 1
create table department(
id varchar(20) PRIMARY KEY,
name varchar(20),
created_at timestamp,
);

create table inventory(
id varchar(20) PRIMARY KEY,
name varchar(20),
department_id varchar(20),
created_at timestamp,
CONSTRAINT fk_inventory_department
	FOREIGN KEY (department_id) 
	REFERENCES department(id)
);

create table address_store(
id varchar(20) PRIMARY KEY,
enc_address varchar(20),
inventory_id varchar(20),
created_at timestamp,
CONSTRAINT fk_address_inventory
	FOREIGN KEY (inventory_id) 
	REFERENCES inventory(id)
)