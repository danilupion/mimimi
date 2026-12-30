---
'@mimimi/server': patch
'@mimimi/web': patch
---

Texts that would take too long to say (hundreds of digits or Chinese characters) are refused instead of using up the
server's memory, new recordings stop at a set total size, speaking takes less memory, and the URL of a request for
something that isn't there no longer reaches the logs
