import bcrypt from "bcrypt";

const saltRounds = 10;
const myPassword = "admin1122"; // The password you want to hash

bcrypt.hash(myPassword, saltRounds).then((hash) => {
  console.log("----------------------------");
  console.log("YOUR HASHED PASSWORD:");
  console.log(hash);
  console.log("----------------------------");
});
