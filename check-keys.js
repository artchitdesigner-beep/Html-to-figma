const fs = require('fs');
const data = JSON.parse(fs.readFileSync('backend_response.json', 'utf8'));

function checkKeys(node) {
    if (node.style && 'borderWidth' in node.style) {
        console.log('Found borderWidth in style!');
        console.log('Value:', node.style.borderWidth);
        return true;
    }
    if (node.children) {
        for (const child of node.children) {
            if (checkKeys(child)) return true;
        }
    }
    return false;
}

if (checkKeys(data)) {
    console.log('Success: borderWidth found.');
} else {
    console.log('Failure: borderWidth NOT found.');
}
