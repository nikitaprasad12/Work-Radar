import re
S='/home/claude/wr2/src/'
css=open(S+'styles.css').read()
js=''.join(open(S+f).read()+'\n' for f in ['topo.js','data.js','core.js','auth.js','pages1.js','pages2.js','pages3.js','shell.js'])
t=open('/home/claude/wr2/template.html').read()
t=t.replace('/*CSS*/',css).replace('/*JS*/',js.replace('</script','<\\/script'))
open('/home/claude/wr2/dist/index.html','w').write(t)
print(len(t))
