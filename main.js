let car
var acc = 0.04
var max_speed = 6
var turn_velocity = 0.06
var height = 600
var width = 1200
var friction = 0.01
var wall_thickness = 20
let wall1 = {x:0,y:0,w:wall_thickness,h:height}
let wall2 = {x:wall_thickness,y:0,w:width-wall_thickness,h:wall_thickness}
let wall3 = {x:width-wall_thickness,y:0,w:wall_thickness,h:height}
let wall4 = {x:wall_thickness,y:height-wall_thickness,w:width-wall_thickness,h:wall_thickness}
let points = [{x:350,y:475},{x:200,y:425},{x:100,y:300},{x:200,y:175},{x:350,y:125},{x:450,y:100},{x:600,y:150},{x:850,y:125},{x:1000,y:175},{x:1100,y:300},{x:1000,y:425},{x:850,y:475},{x:750,y:520},{x:600,y:500}]
points.reverse()
let start_line = {x:345,y:455,w:10,h:40}
var race_start_time
let end
let closestDistance = Infinity
let on_grass = false
let cars = []
var car_population = 20
var max_laps = 10
let training = true
var gens = 0
var max_gens = 15
let ai_car
var wait = 2
let race_winner
let race_finished = false
var spf = 30
var spg = 18000
var gen_steps = 0
function setup() {
    createCanvas(1200, 600)
    for (let x = 0;x<car_population;x++) {
        cars.push(new Car(null,false))
    }
}



function draw() {
    if (!training && !race_finished){    
        background(40, 120, 40)      

        drawTrack(255,255,255,40)
        drawTrack(70,70,70,35)
        drawTrack(255,255,0,3)
        noStroke()

        drawStartLine()
        
        fill(0)
        rect(wall1.x,wall1.y,wall1.w,wall1.h)
        rect(wall2.x,wall2.y,wall2.w,wall2.h)
        rect(wall3.x,wall3.y,wall3.w,wall3.h)
        rect(wall4.x,wall4.y,wall4.w,wall4.h)

        drawTree(145,155,40,60)
        drawTree(195,315,40,60)


        moveAI(ai_car)
        movePlayer()
        updateCar(car)
        drawCar(ai_car,0,0,255)
        drawCar(car,255,0,0)

        document.getElementById("info").innerHTML = "Speed: "+round(car.speed*400/max_speed) +"km/h <br>" +
                                                    "Laps:" + car.lap + "/" + max_laps + "<br>" +
                                                    "Best lap time: " + (car.best_lap_time).toFixed(1) + "<br>" +
                                                    "Time: " + ((millis()-race_start_time)/1000).toFixed(1)

        if (ai_car.end || car.end) {
            if (ai_car.end && car.end) {
                race_winner = "DRAW!"
            } else if (ai_car.end) {
                race_winner = "AI WINS!"
                "You finished the race! Your time was:"+((millis()-race_start_time)/1000).toFixed(1)+ 
                "Your best time was:"+car.best_lap_time 
            } else {
                race_winner = "PLAYER WINS!"
                "You finished the race! Your time was:"+((millis()-race_start_time)/1000).toFixed(1)+ 
                "Your best time was:"+car.best_lap_time 
            }

            race_finished = true            
        }            
                                                         
         
    }else if (training && !race_finished){
        background(0)      

        for(let sim = 0; sim < spf; sim++){
            for(let x = 0; x < cars.length; x++){
                moveAI(cars[x])
                gen_steps++
                if(gen_steps>=spg){
                    nextGen()
                    gen_steps = 0
                }         
            }
        }
        let best = getBestCar()
        fill(255)
        text("Best Fitness: " +best.fitness.toFixed(0),20,40)        
        fill(255)
        text("Generation: " + gens,20,20)               
    }
    if (race_finished) {
        background(0);
        fill(255);
        textSize(40);
        textAlign(CENTER);
        text(race_winner, width / 2, height / 2);
    }
}



function Car(brain,brain_exist) {
    this.x = 330
    this.y = 480
    this.w = 20
    this.h = 10
    this.speed = 0
    this.direction = 0
    this.current_lap_start = millis()
    this.last_lap_time = 0
    this.end = false
    this.best_lap_time = Infinity
    this.checkpoint = 0
    this.on_start_line = false
    this.lap = 0
    this.oldX
    this.oldY
    this.current_lap_time
    this.fitness = 0
    this.crashes = 0
    this.hitWall = false
    if (brain_exist){
        this.brain = brain
    } else {
        this.brain = new NeuralNetwork(8,8,2)
    }
}


function checkCollision(car) {
    let collision = false
    let hw = car.w / 2
    let hh = car.h / 2
    let cos_d = Math.cos(car.direction)
    let sin_d = Math.sin(car.direction)
    let fr = {x:car.x + hw * cos_d - hh * sin_d,y:car.y + hw * sin_d + hh * cos_d}
    let fl = {x:car.x - hw * cos_d - hh * sin_d,y:car.y - hw * sin_d + hh * cos_d}
    let bl = {x:car.x - hw * cos_d + hh * sin_d,y:car.y - hw * sin_d - hh * cos_d}
    let br = {x:car.x + hw * cos_d + hh * sin_d,y:car.y + hw * sin_d - hh * cos_d}

    if (fr.x>wall3.x||fr.x<wall1.x+wall_thickness||fl.x>wall3.x||fl.x<wall1.x+wall_thickness||bl.x>wall3.x||bl.x<wall1.x+wall_thickness||br.x>wall3.x||br.x<wall1.x+wall_thickness){
        collision = true
    } 
    if (fr.y>wall4.y||fr.y<wall2.y+wall_thickness||fl.y>wall4.y||fl.y<wall2.y+wall_thickness||bl.y>wall4.y||bl.y<wall2.y+wall_thickness||br.y>wall4.y||br.y<wall2.y+wall_thickness){
        collision = true
    }
    return collision
}


function drawTrack(R,G,B,thickness){
    stroke(R,G,B)
    strokeWeight(thickness)
    noFill()
    beginShape()
    curveVertex(points[points.length-1].x,points[points.length-1].y)
    for(let x =0;x<points.length;x++){
        curveVertex(points[x].x,points[x].y)
    }
    curveVertex(points[0].x,points[0].y)
    curveVertex(points[1].x,points[1].y)
    endShape()
}


function drawStartLine() {
    let size = 5
    for(let row = 0; row < start_line.h/size; row++) {
        for(let col = 0; col < start_line.w/size; col++) {
            if((row + col) % 2 === 0) {
                fill(255);
            } else {
                fill(0);
            }
            rect(start_line.x + col * size,start_line.y + row * size,size,size)
        }
    }
}
function drawTree(x,y,w,h){
    fill(20,100,20)
    circle(x+5,y-15,w)
    fill(100,60,20)
    rect(x,y,w/4,h-w+5)
}


function checkAndUpdateLaps(car){
    let touching = false
    if(dist(car.x,car.y,start_line.x+start_line.w,start_line.y+start_line.h)<50){
        touching = true
    }
    if(touching && !car.on_start_line && car.checkpoint >= points.length){
        car.last_lap_time =(millis() - car.current_lap_start) / 1000;
        if(car.last_lap_time < car.best_lap_time){
           car.best_lap_time = car.last_lap_time
        }
        car.current_lap_start = millis()
        car.lap++
        car.checkpoint = 0
        if (car.lap>=max_laps){
            car.end = true
        }
        car.on_start_line = true
    }
    if(!touching){
        car.on_start_line = false
    }        
}



function DistFromRoad(car){

    let hw = car.w / 2
    let hh = car.h / 2
    let cos_d = Math.cos(car.direction)
    let sin_d = Math.sin(car.direction)
    let fr = {x:car.x + hw * cos_d - hh * sin_d,y:car.y + hw * sin_d + hh * cos_d}
    let fl = {x:car.x - hw * cos_d - hh * sin_d,y:car.y - hw * sin_d + hh * cos_d}
    let bl = {x:car.x - hw * cos_d + hh * sin_d,y:car.y - hw * sin_d - hh * cos_d}
    let br = {x:car.x + hw * cos_d + hh * sin_d,y:car.y + hw * sin_d - hh * cos_d}

    let smallest_dist = Infinity
    for(let i = 0; i < points.length; i++){
        let p1 = points[i]
        let p2 = points[(i + 1) % points.length]
        smallest_dist = Math.min(smallest_dist,distanceToSegment(fr, p1, p2))
        smallest_dist = Math.min(smallest_dist,distanceToSegment(fl, p1, p2))
        smallest_dist = Math.min(smallest_dist,distanceToSegment(br, p1, p2))
        smallest_dist = Math.min(smallest_dist,distanceToSegment(bl, p1, p2))
    }
    return smallest_dist
}


function distanceToSegment(point, p1, p2){
    let dist_x = p2.x - p1.x
    let dist_y = p2.y - p1.y

    if(dist_x ** 2 +dist_y ** 2 === 0){
        return dist(point.x,point.y,p1.x,p1.y)
    }

    let t =((point.x - p1.x) * dist_x + (point.y - p1.y) * dist_y) / (dist_x ** 2 +dist_y ** 2)
    t = constrain(t, 0, 1)
    let closestX = p1.x + t * dist_x
    let closestY = p1.y + t * dist_y
    return dist(point.x,point.y,closestX,closestY)
}



function updateCar(car){
    car.oldX = car.x
    car.oldY = car.y
    car.x += Math.cos(car.direction) * car.speed
    car.y += Math.sin(car.direction) * car.speed
    checkAndUpdateLaps(car)
    if(checkCollision(car)){
        if(!car.hitWall){
            car.crashes++
        }
        car.hitWall = true

        car.x = car.oldX
        car.y = car.oldY
        car.speed *= -0.3
    } else {
        car.hitWall = false
    }
    let target_point =points[car.checkpoint % points.length]
    if(dist(car.x,car.y,target_point.x,target_point.y) < 100){
        car.checkpoint++;
    }
    calculateFitness(car)
}


function drawCar(car,R,G,B){
    fill(R,G,B)
    push()
    translate(car.x,car.y)
    rotate(car.direction)
    rectMode(CENTER)
    rect(0,0,car.w,car.h)
    pop()
}



function movePlayer(){
    if (DistFromRoad(car)>25){
        on_grass = true
    } else {
        on_grass = false
    }
    if(!on_grass){
        if(car.speed > 0){
            car.speed -= friction
            if(car.speed < 0){
                car.speed = 0
            }
        }
        if(car.speed < 0){
            car.speed += friction
            if(car.speed > 0){
                car.speed = 0
            }
        }
    } else{
        if(car.speed > 0){
            car.speed -= friction*2
            if(car.speed < 0){
                car.speed = 0
            }
        }
        if(car.speed < 0){
            car.speed += friction*2
            if(car.speed > 0){
                car.speed = 0
            }
        }
    }

    if (keyIsDown(UP_ARROW) || keyIsDown(87)) {
        if(!on_grass){
            car.speed += acc
            if (car.speed > max_speed) {
                car.speed = max_speed
            }
        } else{
            car.speed += acc
            if (car.speed > max_speed*0.6) {
                car.speed = max_speed*0.6
            }
        }
    }      
    
    if (keyIsDown(DOWN_ARROW)||keyIsDown(83)){
        if (car.speed<0){
            car.speed -= acc
            if (car.speed<(-max_speed*0.3)){
                car.speed = -max_speed*0.3
            }
        } else{
            car.speed-=acc
        }
    }
    if(Math.abs(car.speed) > 0.1){
        if(keyIsDown(LEFT_ARROW)||keyIsDown(65)){
            car.direction -= turn_velocity * Math.abs(car.speed/max_speed)
        }
        if(keyIsDown(RIGHT_ARROW)||keyIsDown(68)){
            car.direction += turn_velocity * Math.abs(car.speed/max_speed)
        }
    }
}



function getRandomNum(min,max) {
    return Math.random()*(max-min) + min
}

function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min) + min)
}


class NeuralNetwork {
    constructor(inputs,hidden,output) {
        this.inputs = inputs
        this.hidden = hidden
        this.output = output
        this.weights = []
        this.biases = []
        this.hidden_biases = []
        this.hidden_weights = []
        for (let i = 0;i < this.hidden; i++) {
            let input_weight = []
            for (let x = 0;x < this.inputs; x++){
                input_weight.push(getRandomNum(-1,1))
            }
            this.weights.push(input_weight)
            this.biases.push(getRandomNum(-1,1))
        }
        for (let i = 0;i < this.output; i++) {
            let input_weight = []
            for (let x = 0;x < this.hidden; x++){
                input_weight.push(getRandomNum(-1,1))
            }
            this.hidden_weights.push(input_weight)
            this.hidden_biases.push(getRandomNum(-1,1))
        }
    }
    copy() {
        let clone = new NeuralNetwork(this.inputs,this.hidden,this.output)
        clone.weights = []
        clone.biases = []
        clone.hidden_weights= []
        clone.hidden_biases = []
        for (let x = 0;x<this.hidden;x++){
            let input_weight = []
            for (let y =0;y<this.inputs;y++) {
                input_weight.push(this.weights[x][y])
            }
            clone.weights.push(input_weight)
            clone.biases.push(this.biases[x])
        }
        for (let i = 0;i<this.output;i++){
            let input_weight = []
            for (let x = 0;x<this.hidden;x++) {
                input_weight.push(this.hidden_weights[i][x])
            }
            clone.hidden_weights.push(input_weight)
            clone.hidden_biases.push(this.hidden_biases[i])

        }
        return clone
    }
    think(info){
        let neuron_sums = []
        for (let i = 0;i < this.hidden; i++) {
            let sum = 0
            for (let x = 0;x < this.inputs; x++){
                sum += info[x]*this.weights[i][x]
            }
            sum += this.biases[i]
            neuron_sums.push(Math.tanh(sum))
        }
    
        let move = []
        for (let i = 0;i < this.output; i++) {
            let sum = 0
            for (let x = 0;x < this.hidden; x++){
                sum += neuron_sums[x]*this.hidden_weights[i][x]
            }
            sum += this.hidden_biases[i]
            move.push(Math.tanh(sum))
        }
        
        return move
    }
    mutate(rate) {
        let mutate_rate = 0.1
        let num = 0
        for(let x = 0;x < this.hidden;x++){
            for(let y = 0;y < this.inputs;y++){
                if (Math.random()<rate){
                    num = getRandomNum(-0.3,0.3)
                    this.weights[x][y] += num
                }
            }
            if (Math.random()<rate){
                num = getRandomNum(-mutate_rate,mutate_rate)
                this.biases[x] += num
            }
            
        }  
        for(let x = 0;x < this.output;x++){
            for(let y = 0;y < this.hidden;y++){
                if (Math.random()<rate){
                    num = getRandomNum(-0.1,0.1)
                    this.hidden_weights[x][y] += num
                }
            }
            if (Math.random()<rate){
                num = getRandomNum(-mutate_rate,mutate_rate)
                this.hidden_biases[x] += num
            }
            
        }
    }    
}


function calculateFitness(car){
    let target =points[car.checkpoint % points.length]
    let d = dist(car.x,car.y,target.x,target.y)
    car.fitness =car.lap * 50000 +car.checkpoint * 1000 +(100 - Math.min(d,100)) - 500 * car.crashes

}


function getBestCar(){
    let best = cars[0]
    for(let x = 0;x<cars.length;x++){
        if(cars[x].fitness > best.fitness){
            best = cars[x]
        }
    }
    return best
}


function nextGen() {
    let best_laps = -1
    for (let x = 0;x<cars.length;x++){
        if (best_laps<cars[x].lap){
            best_laps = cars[x].lap
        }
    }
    if(gens<max_gens-1 && best_laps < 1){
        cars.sort((a, b) => b.fitness - a.fitness)
        gens++ 
        let good_brains = cars.slice(0, 3)
        let new_guys = []
        for (let i = 0; i < good_brains.length; i++) {
            new_guys.push(new Car(good_brains[i].brain.copy(), true))
        }
        while (new_guys.length < car_population) {
            let parent = getRandomInt(0, 3)
            let brain = good_brains[parent].brain.copy()
            brain.mutate(0.2)
            new_guys.push(new Car(brain, true))
        }
        cars = new_guys
        document.getElementById("info2").innerHTML = "Loading " + (100*gens/max_gens).toFixed(1) + "%"
    } else {
        let best = cars[0]
        ai_brain = best.brain.copy()
        ai_car = new Car(ai_brain, true)
        ai_car.x = 280
        ai_car.y = 480
        ai_car.direction = 0
        car = new Car()
        training = false
        race_start_time = millis()
        document.getElementById("info").innerHTML = ""
    }
}


function sensor(car, angle){
    let angle1 =car.direction +radians(angle)
    let max_dist = 200

    for(let d = 0; d < max_dist; d += 10){
        let point = {x:car.x +Math.cos(angle1) * d,y:car.y +Math.sin(angle1) * d}
        if(distanceToTrack(point)**2 > 625){
            return d / max_dist
        }
    }
    return 1
}
function getInputs(car){
    let target =points[car.checkpoint % points.length]
    let relative_angle = Math.atan2(target.y-car.y,target.x-car.x) - car.direction
    return [sensor(car,-45),sensor(car,-22.5),sensor(car,0),sensor(car,22.5),sensor(car,45),car.speed/max_speed,Math.sin(relative_angle),Math.cos(relative_angle)]
}
function distanceToTrack(point){
    let smallest = Infinity
    for(let i = 0; i < points.length; i++){
        let p1 = points[i]
        let p2 = points[(i + 1) %points.length]
        smallest =Math.min(smallest,distanceToSegment(point,p1,p2))
    }
    return smallest
}
function drawSensor(car, angle){

    let angle1 = 
        car.direction +
        radians(angle);

    stroke(255,0,255);

    line(
        car.x,
        car.y,
        car.x + Math.cos(angle1)*200,
        car.y + Math.sin(angle1)*200
    );

    noStroke();
}

function moveAI(car){
    let outputs = car.brain.think(getInputs(car))

    if(DistFromRoad(car)**2>625){
        if(car.speed > 0){
            car.speed -= friction*5
            if(car.speed < 0){
                car.speed = 0
            }
        }
        if(car.speed < 0){
            car.speed += friction*5
            if(car.speed > 0){
                car.speed = 0
            }
        }
        if (outputs[0]>0){
            car.speed += acc * outputs[0]
            if (car.speed > max_speed*0.6) {
                car.speed = max_speed*0.6
            }
        } else if (outputs[0]<0){
            if (car.speed<0){
                car.speed -= acc
                if (car.speed<(-max_speed*0.3)){
                    car.speed = -max_speed*0.3
                }
            } else{
                car.speed-=acc
            }
        }

    } else {
        if(car.speed > 0){
            car.speed -= friction
            if(car.speed < 0){
                car.speed = 0
            }
        }
        if(car.speed < 0){
            car.speed += friction
            if(car.speed > 0){
                car.speed = 0
            }
        }
        if (outputs[0]>0){
            car.speed += acc * outputs[0]
            if (car.speed > max_speed) {
                car.speed = max_speed
            }
        } else if (outputs[0]<0){
            if (car.speed<0){
                car.speed -= acc
                if (car.speed<(-max_speed*0.3)){
                    car.speed = -max_speed*0.3
                }
            } else{
                car.speed-=acc
            }
        }
    }
   
    if(Math.abs(car.speed) > 0.1){        
        car.direction += Math.abs(car.speed/max_speed) * outputs[1] * turn_velocity
    }
    updateCar(car)
}