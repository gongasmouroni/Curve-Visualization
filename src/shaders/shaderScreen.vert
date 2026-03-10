#version 300 es

#define SCREEN_VERTICES 4

in uint index;

uniform vec2 u_screenVertices[SCREEN_VERTICES];

void main(){
    gl_Position = vec4(u_screenVertices[index], 0.0, 1.0);
}