// The translator built into a browser swaps the words of the page for its own
// elements. React then removes or moves a node that is no longer where it put
// it, the browser throws, and the whole page falls. These two calls become
// patient: a node that is gone is not removed twice, and a new one is put at
// the end when its neighbour has disappeared. Runs before React starts.
export const translatorGuard = `(function(){try{
var p=Node.prototype,remove=p.removeChild,insert=p.insertBefore;
function own(parent,node){while(node&&node.parentNode!==parent)node=node.parentNode;return node}
p.removeChild=function(child){
if(child&&child.parentNode!==this){var held=own(this,child);if(held)remove.call(this,held);return child}
return remove.apply(this,arguments)};
p.insertBefore=function(node,next){
if(next&&next.parentNode!==this)return insert.call(this,node,own(this,next)||null);
return insert.apply(this,arguments)};
}catch(e){}})();`;
