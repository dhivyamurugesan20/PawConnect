const u=id=>`https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`
const shelters=[{name:'Paws Haven Shelter',phone:'+91 98400 11223',email:'hello@pawshaven.org'},{name:'Second Chance Rescue',phone:'+91 98410 44556',email:'care@secondchance.org'},{name:'Tail Waggers Home',phone:'+91 98420 77889',email:'team@tailwaggers.org'}]
const rows=[
['Bruno','Dog','Golden Retriever','2 years',2,'Male','Large','Chennai','Available','1552053831-71594a27632d','Gentle giant who loves fetch and belly rubs. Great with kids.',['Friendly','Playful','Loyal']],
['Luna','Cat','Siamese','1 year',1,'Female','Small','Bengaluru','Available','1513360371669-4adf3dd7dff8','Chatty lap cat who follows you from room to room.',['Affectionate','Vocal','Curious']],
['Coco','Puppy','Beagle','4 months',0.3,'Female','Small','Hyderabad','Available','1537151625747-768eb6cf92b2','Curious pup with a big nose and endless energy.',['Energetic','Sweet','Clever']],
['Mittens','Kitten','Domestic Shorthair','3 months',0.25,'Female','Small','Chennai','Available','1518791841217-8f162f1e1131','Tiny, fluffy and fearless. Already litter trained.',['Playful','Cuddly','Bold']],
['Thumper','Rabbit','Holland Lop','1 year',1,'Male','Small','Coimbatore','Available','1585110396000-c9ffd4e4b308','Calm bunny who enjoys fresh greens and gentle pets.',['Calm','Gentle','Shy']],
['Max','Dog','Siberian Husky','3 years',3,'Male','Large','Mumbai','Pending','1605568427561-40dd23c2acea','Athletic and talkative. Needs an active family and a secure yard.',['Active','Vocal','Smart']],
['Simba','Cat','Orange Tabby','2 years',2,'Male','Medium','Chennai','Available','1574158622682-e40e69881006','Easygoing tabby who loves sunny windows and treats.',['Relaxed','Social','Greedy']],
['Biscuit','Puppy','Labrador','5 months',0.4,'Male','Medium','Pune','Available','1587300003388-59208cc962cb','Bouncy lab pup learning sit and shake.',['Eager','Friendly','Goofy']],
['Shadow','Cat','Bombay','5 years',5,'Male','Medium','Bengaluru','Available','1533738363-b7f9aef128ce','Quiet black cat looking for a calm home.',['Quiet','Loyal','Independent']],
['Daisy','Dog','Corgi','4 years',4,'Female','Medium','Madurai','Available','1612536057832-2ff7ead58194','Cheerful corgi who adores walks and people.',['Cheerful','Social','Stubborn']],
['Pepper','Other','Guinea Pig','1 year',1,'Female','Small','Chennai','Available','1548767797-d8c844163c4c','Squeaky little friend who greets you at feeding time.',['Chatty','Gentle','Curious']],
['Rocky','Dog','Indian Pariah','6 years',6,'Male','Medium','Trichy','Available','1583337130417-3346a1be7dee','Street-smart senior, calm and extremely loyal.',['Calm','Loyal','Protective']]]
export const PETS=rows.map((r,i)=>({id:i+1,name:r[0],type:r[1],breed:r[2],age:r[3],ageYrs:r[4],gender:r[5],size:r[6],location:r[7],status:r[8],img:u(r[9]),description:r[10],personality:r[11],
 health:'Health check done, dewormed and in good condition.',vaccination:i%4===3?'Partially vaccinated':'Fully vaccinated',
 requirements:'Stable home, regular vet visits, and a commitment to lifelong care.',shelter:shelters[i%3],created:Date.now()-i*86400000}))
export const SEED_USERS=[{name:'Demo Adopter',email:'adopter@pawconnect.com',phone:'9000000001',password:'demo123',role:'adopter'},{name:'Paws Haven Shelter',email:'shelter@pawconnect.com',phone:'9000000002',password:'demo123',role:'shelter'}]
export const SEED_APPS=[
{id:'a1',petId:1,applicant:'Priya Raman',email:'priya@example.com',phone:'9876543210',city:'Chennai',housing:'House',reason:'We have a big garden and a lot of love to give.',date:'2026-12-10',status:'Pending'},
{id:'a2',petId:2,applicant:'Arjun Mehta',email:'arjun@example.com',phone:'9812345678',city:'Bengaluru',housing:'Apartment',reason:'Looking for a calm companion for work-from-home days.',date:'2026-12-05',status:'Pending'},
{id:'a3',petId:7,applicant:'Demo Adopter',email:'adopter@pawconnect.com',phone:'9000000001',city:'Chennai',housing:'Apartment',reason:'Simba would be a perfect fit for our family.',date:'2026-12-12',status:'Pending'},
{id:'a4',petId:10,applicant:'Demo Adopter',email:'adopter@pawconnect.com',phone:'9000000001',city:'Chennai',housing:'Apartment',reason:'Daisy loves walks and so do we.',date:'2026-11-28',status:'Approved'}]
export const STORIES=[
{pet:'Max',family:'The Nair Family',date:'March 2026',img:u('1605568427561-40dd23c2acea'),text:'Max now hikes every weekend with the kids. He sleeps at the foot of their beds like he always lived here.'},
{pet:'Whiskers',family:'Kavya & Rohit',date:'June 2026',img:u('1514888286974-6c03e2ca1dba'),text:'Whiskers was shy for a week. Now she greets us at the door every evening.'},
{pet:'Duke',family:'The Iyer Family',date:'September 2026',img:u('1591769225440-811ad7d6eab3'),text:'Duke turned our quiet home into a happy, noisy one. Best decision we ever made.'}]
