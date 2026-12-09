'use strict'

const TAG_ALL_RX = /<[^>]+>/g

// Trimmed: a title that starts with an image (the Kamelet icons) would otherwise keep the
// space that followed it.
module.exports = (html) => html && html.replace(TAG_ALL_RX, '').trim()
