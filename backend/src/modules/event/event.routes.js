const router = require("express").Router()
const controller = require('./event.controller.js')

router.post('/',controller.addEvent)