function AddRow(){
   
    var Table = document.getElementById("table1")
    var length = Table.rows.length;
    var newRow = Table.insertRow(length)
    
    
    var nameCol = newRow.insertCell(0);
    var phoneCol = newRow.insertCell(1);
    var actionCol = newRow.insertCell(2);

    nameCol.innerHTML = "未命名";
    phoneCol.innerHTML = "无联系方式";
    actionCol.innerHTML = '<button onclick="EditRow(this)">编辑</button><button onclick="DeleteRow(this)">删除</button>';


}

function DeleteRow(button){
    var row = button.parentNode.parentNode;
    
    row.parentNode.removeChild(row);
}

function EditRow(button){
    var row = button.parentNode.parentNode;
     
    var name = row.cells[0];
    var phone = row.cells[1];
    const nameInput = document.createElement('input');
    nameInput.className = "td-overlay-input";
    nameInput.type = "text";
    nameInput.placeholder = name.textContent;
    name.appendChild(nameInput);

    const phoneInput = document.createElement('input');  
    phoneInput.className = "td-overlay-input";
    phoneInput.type = "text";
    phoneInput.placeholder = phone.textContent;
    phone.appendChild(phoneInput);
    console.log(phone);

     
    const ApplyButton = document.createElement('button');
    
    button.appendChild(ApplyButton);

    }