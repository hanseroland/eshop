const { User } = require('../models/user');
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

router.get('/', async (req, res) => {
    const userList = await User.find().select('-passwordHash');
    if (!userList) {
        res.status(500).json({ success: false });
    }
    res.send(userList);
});

router.get('/:id', async (req, res) => {
    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
        res.status(500).json({ success: false });
    }
    res.status(200).send(user);
});

router.post('/', async (req, res) => {
    let user = new User({
        name: req.body.name,
        email: req.body.email,
        passwordHash: bcrypt.hashSync(req.body.password, 10),
        phone: req.body.phone,
        isAdmin: req.body.isAdmin,
        street: req.body.street,
        apartment: req.body.apartment,
        zip: req.body.zip,
        country: req.body.country,
    });
    user = await user.save();
    if (!user)
        return res.status(404).send('L\'utilisateur ne peut pas être créé');
    res.send(user);

});

//Création d'un compte utilisateur
router.post('/register', async (req, res) => {



    try {
        const userExists = await User.findOne({ email: req.body.email });
        if (userExists) {
            return res.status(409).send({ success: false, message: 'Cet utilisateur existe déjà.' });
        }

        // Création d'un nouvel utilisateur
        const hashedPassword = bcrypt.hashSync(req.body.password, 10);
        const newUser = new User({
            name: req.body.name,
            email: req.body.email,
            passwordHash: hashedPassword,
            isAdmin: req.body.isAdmin || false,
        });

        const savedUser = await newUser.save();

        res.status(201).send({
            success: true,
            message: 'Utilisateur créé avec succès.',
            data: {
                id: savedUser._id,
                name: savedUser.name,
                email: savedUser.email,
                isAdmin: savedUser.isAdmin,
            },
        });
    } catch (err) {
        res.status(500).send({ success: false, message: 'Erreur serveur.', error: err.message });
    }

})

router.post('/login', async (req, res) => {

    try {
        let user = await User.findOne({
            email: req.body.email
        });


        if (!user) {
            return res.status(404).send('Utilisateur non trouvé');
        }

        const validPassword = bcrypt.compareSync(req.body.password, user.passwordHash);
        if (!validPassword) {
            return res.status(401).send({ success: false, message: 'Mot de passe incorrect.' });
        }

        // Création du token JWT
        const secret = process.env.JWT_SECRET;
        const token = jwt.sign(
            {
                userId: user._id,
                isAdmin: user.isAdmin,
            },
            secret,
            { expiresIn: '1d' } // Expire en 1 jour
        );

        const cookieDomain = process.env.NODE_ENV === 'production'
            ? 'https://resume-ai-frontend-mu.vercel.app/'
            : 'localhost';

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', // 
            sameSite: process.env.NODE_ENV === 'production' ? 'None' : 'Lax', // 'None' en production pour CORS, 'Lax' en local est plus sécurisé
            expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
            path: '/',
            domain: cookieDomain // ✅ Active cette ligne !
        });

        // Réponse avec le token
        res.status(200).send({
            success: true,
            message: 'Connexion réussie.',
            //token: token,
            data: {
                id: user._id,
                email: user.email,
                isAdmin: user.isAdmin,
            },
        });

    } catch (err) {
        console.error("Erreur serveur lors de la connexion :", err);
        res.status(500).send({ success: false, message: 'Erreur serveur interne lors de la connexion.', error: err.message });
    }

});

router.put('/:id', async (req, res) => {
    const userExist = await User.findById(req.params.id);
    let newPassword;
    if (req.body.password) {
        newPassword = bcrypt.hashSync(req.body.password, 10)
    } else {
        newPassword = userExist.passwordHash;
    }
    const user = await User.findByIdAndUpdate(
        req.params.id,
        {
            name: req.body.name,
            email: req.body.email,
            passwordHash: newPassword,
            phone: req.body.phone,
            isAdmin: req.body.isAdmin,
            street: req.body.street,
            apartment: req.body.apartment,
            zip: req.body.zip,
            country: req.body.country,
        }, { new: true }
    );

    if (!user)
        return res.status(404).send('L\'utilisateur ne peut pas être mis à jour');
    res.send(user);

});

router.delete('/:id', (req, res) => {
    User.findByIdAndRemove(req.params.id).then(user => {
        if (user) {
            return res.status(200).json({ success: true, message: 'Utilisateur supprimé' });
        } else {
            return res.status(404).json({ success: false, message: 'Utlilisateur non trouvé' });
        }
    }).catch(err => {
        return res.status(400).json({ success: false, error: err });
    });

});

router.get(`/get/count`, async (req, res) => {
    const userCount = await User.countDocuments();
    if (!userCount) {
        res.status(500).json({ success: false });
    }
    res.send({
        count: userCount
    });
});



module.exports = router;