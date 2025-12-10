const express = require('express');
const app = express();
const morgan = require('morgan');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const cors = require('cors');
const expressJwt = require('express-jwt');
const errorHandler = require('./hepers/error-handler')
const cookieParser = require('cookie-parser');
require('dotenv/config');

//const authJwt = require('./hepers/jwt');



const secret = process.env.PASS_SEC;
const api = process.env.API_URL;
const env = process.env.NODE_ENV;

//middleware
app.use(
    bodyParser.json({
        verify: function (req, res, buf) {
            req.rawBody = buf;
        }
    })
);
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

//cors
const allowedOrigins =
    env === 'development'
        ? (process.env.CORS_ORIGIN_LOCAL
            ? process.env.CORS_ORIGIN_LOCAL.split(',')
            : ['http://localhost:3000', 'http://localhost:5000'])
        : (process.env.CORS_ORIGIN_ONLINE
            ? process.env.CORS_ORIGIN_ONLINE.split(',')
            : []);


//cors
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS A'));
        }
    },
    credentials: true,
    methods: "GET,PUT,DELETE,POST,PATCH"
}));
//Middleware

app.use(morgan('tiny'));
async function isRevoked(req, payload, done) {
    if (!payload.isAdmin) {
        done(null, true)
    }

    done();
}


/*app.use(expressJwt({
    secret: secret,
    algorithms: ['HS256'],
    isRevoked: isRevoked
}).unless({
    path: [
        { url: /\/public\/uploads(.*)/, methods: ['GET', 'OPTIONS'] },
        { url: /\/api\/v1\/products(.*)/, methods: ['GET', 'OPTIONS'] },
        { url: /\/api\/v1\/categories(.*)/, methods: ['GET', 'OPTIONS'] },
        `${api}/users/login`,
        `${api}/users/register`,

    ]
})

);*/


app.use('/public/uploads', express.static(__dirname + '/public/uploads'));
app.use(errorHandler);



//routes


const productsRouter = require('./routes/products');
const usersRouter = require('./routes/users');
const ordersRouter = require('./routes/orders');
const categoriesRouter = require('./routes/categories');


// http://localhost:3000/api/v1/


app.use(`${api}/products`, productsRouter);
app.use(`${api}/users`, usersRouter);
app.use(`${api}/orders`, ordersRouter);
app.use(`${api}/categories`, categoriesRouter);

const mongoURL =
    env === 'development'
        ? process.env.MONGODB_URL_LOCAL
        : process.env.MONGODB_URL_ONLINE;

mongoose.set("strictQuery", false);
mongoose.connect(mongoURL).then(() => console.log('DBconnection succès!'))
    .catch((err) => {
        console.log(err);
    });

app.listen(process.env.PORT || 5000, () => {
    console.log(api);
    console.log('App listening on port http://localhost:5000');
});