from datetime import datetime
def bussines():
 try:
  while True:

    d={}
    name=input("Inter your name: ")

    if(name=="exit"):
        break
    
    location=input("Enter addres: ")
    
    ammount=float(input("Inter your ammount: "))

    date=input("enter date:")
    phone_number = input("Enter your 10-digit phone number: ")
    if len(phone_number) == 10 and phone_number.isdigit():
        print("Phone number verified!")
    else:
        print("❌ Error: Phone number must be exactly 10 digits. Try again!")
        continue
            
      
        
    d["name"]=name
    d["location"]=location
    d["ammount"]=ammount
    d["date"]=date
    d["phone_number"]=phone_number

    print("Save Contact",d)
    
    with open("Costomer.txt","a") as f:
       f.write(f"Name: {d['name']}, Phone: {d['phone_number']}, Amount: {d['ammount']} ,date: {d['date']} ,location:  {d['location']}\n"
    )
       print("\n--- Updated Costomer List ---")
       with open("Costomer.txt","r") as f:
          d=f.read()
          print(d)
       print("\n------------------------------\n")
              
          
 except Exception as e:
    print("kuch galti ho gaya ha ",e)

     
def find_number():
   target_number=input("Enter what number yo find: ")

   with open("Costomer.txt","r") as f:
      for line in f:
         if target_number in line:
            print(line)
            clean_line=line.split(",")
            split_amount=clean_line[2].split(":") [1].strip()
            old_amount=float(split_amount)
            opration=input("app kay karn chata ha (+ ya -): ")
            if opration=="+":
               new_sing_name="plus"
            else:
               new_sing_name="minus"
            
            change=float(input(f"Kitna paisa {new_sing_name} karna ha: "))
            if opration=="+":
               new_ammount=old_amount+change
              
            else :
               new_ammount=old_amount-change
               
            clean_line[2]=f" Amount:{new_ammount}"
            today_date=datetime.now().strftime("%d/%m/%Y")
            clean_line[3]=f"date:{today_date}"
            new_line=",".join(clean_line,)
            if not new_line.endswith("\n"): new_line += "\n"

            with open("Costomer.txt","r") as f:
               
             line=f.readlines()
             updat_lines=[]
            for i in line:
               if target_number in i:
                  updat_lines.append(new_line)
               else:
                  updat_lines.append(i)
            with open ("Costomer.txt","w") as f:
               f.writelines(updat_lines)
               print(f"{new_sing_name}: {change}")
               print(new_line.strip())
               break
                    



def main_command():
   user_command=input("ajj kay karna ha: ")
   if "save" in user_command:
      bussines()
   elif "find"in user_command:
      find_number()

main_command()
    






    