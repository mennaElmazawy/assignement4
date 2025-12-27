
const fs = require("node:fs");
const express = require("express");
const path = require("node:path");

const port = 3000;
const usersFile = path.resolve(__dirname, "./users.json")

if (!fs.existsSync(usersFile)) {
    fs.writeFileSync(usersFile, '[]', "utf-8")
}

function readUsers() {
    try {
        const data = fs.readFileSync(usersFile, "utf-8")
        if (!data) {
            return [];
        }
        return JSON.parse(data)
    } catch (error) {
        console.log("error reading users file: ", error)
        return []
    }
}


function writeUsers(users) {
    try {
        fs.writeFileSync(usersFile, JSON.stringify(users))
    } catch (error) {
        console.log("error writing users file: ", error)
    }
}
function validateUserData(name, email, age, isUpdate = false) {
    let errors = [];

    if (!isUpdate) {
        if (name === undefined) {
            errors.push('Name is required');
        }
        if (email === undefined) {
            errors.push('Email is required');
        }
        if (age === undefined || age === null) {
            errors.push('Age is required');
        }
    }

    if (name !== undefined) {
        if (name.trim() === '') {
            errors.push('Name cannot be empty');
        }
    }

    if (email !== undefined) {
        const trimmedEmail = email.trim();
        if (trimmedEmail === '') {
            errors.push('Email cannot be empty');
        } else if (!trimmedEmail.includes('@')) {
            errors.push('Email must contain "@" symbol');
        }
    }

    if (age !== undefined && age !== null) {
        if (typeof age !== 'number' || isNaN(age)) {
            errors.push('Age must be a valid number');
        } else if (age < 0) {
            errors.push('Age must be a non-negative number');
        }
    }


    return errors;
}

const app = express();
app.use(express.json());

app.post("/addUser", (req, res, next) => {
    let users = readUsers();
    const { name, email, age } = req.body;
    const errors = validateUserData(name, email, age);
    if (errors.length > 0) {

        return res.status(400).json({ message: { errors } });
    }
    const userExist = users.find((user) => {
        return user.email == email
    })
    const newUser = {
        id: users.length > 0 ? users[users.length - 1].id + 1 : 1,
        name, email, age
    }

    if (userExist) {
        return res.status(409).json({ message: "Email already exists." })
    } else {
        users.push(newUser)
        writeUsers(users)
        res.status(201).json({ message: "User added successfully" })
        return
    }
})


app.patch("/updateUser/:id", (req, res, next) => {
    let users = readUsers();
    let updatedData = req.body
    let { id } = req.params;
    if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid user ID, Id must be a number' });
    }

    delete updatedData.id;
    let userIndex = users.findIndex((user) => {
        return user.id == id
    })


    if (userIndex !== -1) {
        if (Object.keys(updatedData).length == 0) {
            return res.status(400).json({ message: "No data provided to update" })
        }
        let updatedFields = Object.keys(updatedData).join(", ");
        const errors = validateUserData(updatedData.name, updatedData.email, updatedData.age, true);
        if (errors.length > 0) {
            return res.status(400).json({ message: { errors } });
        }

        users[userIndex] = { ...users[userIndex], ...updatedData };
        writeUsers(users)
        res.status(200).json({ message: `User ${updatedFields} updated successfully` })
        return


    } else {
        return res.status(404).json({ message: "User Id not found" })
    }


})

app.delete("/deleteUser{/:id}" , (req, res, next) => {
    let users = readUsers();
    const id = req.params.id || req.body.id
    if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid user ID, Id must be a number' });
    }
    let userIndex = users.findIndex((user) => {
        return user.id == id
    })
    if (userIndex == -1) {
        return res.status(404).json({ message: "User Id not found" })
    } else {
        users.splice(userIndex, 1)
        writeUsers(users)
        res.status(200).json({ message: "User deleted successfully" })
        return
    }
})

app.get("/user/getByName", (req, res, next) => {
    let users = readUsers();
    const { name } = req.query;
    const user = users.find(user => user.name == name)
    if (user) {
        res.status(200).json(user)
        return
    } else {
        return res.status(404).json({ message: "User name not found." })
    }

})

app.get("/allUsers", (req, res, next) => {
    let users = readUsers();
    res.status(200).json(users)

    return
})

app.get("/user/filter", (req, res, next) => {
    let users = readUsers();
    const { minAge } = req.query;
     if (isNaN(minAge)) {
        return res.status(400).json({ error: 'Invalid user minAge, minAge must be a number' });
    }
    const user = users.filter(user => user.age > Number(minAge))
    if (user.length > 0) {
        res.status(200).json(user)
        return
    } else {
        return res.status(404).json({ message: "no User found." })
    }

})

app.get("/User/:id", (req, res, next) => {
    let users = readUsers();
    const { id } = req.params;
    if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid user ID, Id must be a number' });
    }
    const user = users.find(user => user.id == id)
    if (user) {
        res.status(200).json(user)
        return
    } else {
        return res.status(404).json({ message: "User not found." })
    }

})

app.use("{/*demo}", (req, res, next) => {
    return res.status(404).json({ message: "Page not found." })
})









app.listen(port, () => {
    console.log("server is running on port 3000")
})