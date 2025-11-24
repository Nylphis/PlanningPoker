const express = require('express')
const app = express()
const port = 3000


app.get('/', (req, res) => {
    res.send('Hello World!')
})

app.listen(port, () => {
    console.log(`Example app listening on port ${port}`)
})

/**
 * @return it just return 0 to test the unit testing (+ to test the documentation)
 */
function testing() {
    return 0;
}

module.exports = {testing}