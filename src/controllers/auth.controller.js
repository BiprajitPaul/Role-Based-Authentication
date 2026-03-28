const userModel = require('../models/user.model');
const bycrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
/**
 * 
 * @name registerUserController
 * @description Register a new user,expects username, email and password in the request body, hashes the password and saves the user to the database.
 * @access Public
 */
async function registerUserController(req, res) {
    try {
        const { username, email, password } = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({ message: 'Username, email and password are required' });
        }
        const existingUser = await userModel.findOne({ $or: [{ username }, { email }] });
        if (existingUser) {
            return res.status(400).json({ message: 'Username or email already exists' });
        }
        const saltRounds = 10;
        const hashedPassword = await bycrypt.hash(password, saltRounds);
        const newUser = new userModel({ username, email, password: hashedPassword });
        const token = jwt.sign(
            { id: newUser._id, username: newUser.username, role: newUser.role },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        )
        res.cookie('token', token);

        await newUser.save(); // Save the user to the database after generating the token
        res.status(201).json({ message: 'User registered successfully', token, user: { id: newUser._id, username: newUser.username, email: newUser.email, role: newUser.role } });
    }
    catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
}

/**
 * @name loginUserController
 * @description Login a user, expects email and password in the request body, checks if the user exists and if the password is correct, generates a JWT token and sends it in the response.
 * @access Public
 */

const loginUserController = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await userModel.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }
        const isMatch = await bycrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }
        const token = jwt.sign(
            { id: user._id, username: user.username, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );
        res.cookie('token', token);
        res.status(200).json({ message: 'Login successful', token, user: { id: user._id, username: user.username, email: user.email, role: user.role } });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = { registerUserController, loginUserController };