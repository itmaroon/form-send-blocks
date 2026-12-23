const path=require('node:path');const base=require('@wordpress/scripts/config/webpack.config');
module.exports={...base,mode:'production',entry:{'blocks/member-register/view':path.resolve(__dirname,'../src/blocks/member-register/view.ts')},output:{...base.output,clean:false}};
