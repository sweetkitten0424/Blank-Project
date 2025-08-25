using System.Web.Routing;

namespace SynergyClone.App_Start
{
    public class RouteConfig
    {
        public static void RegisterRoutes(RouteCollection routes)
        {
            routes.MapPageRoute(
                "StaffLogin",
                "login/staff",
                "~/PXP2_Login.aspx"
            );
            routes.MapPageRoute(
                "StudentLogin",
                "login/student",
                "~/PXP2_Login_Student.aspx"
            );
            routes.MapPageRoute(
                "ParentLogin",
                "login/parent",
                "~/PXP2_Login_Parent.aspx"
            );
            routes.MapPageRoute(
                "TeacherLogin",
                "login/teacher",
                "~/PXP2_Login_Teacher.aspx"
            );
            routes.MapPageRoute(
                "AdminLogin",
                "login/admin",
                "~/PXP2_Login_Admin.aspx"
            );
            routes.MapPageRoute(
                "Home",
                "home",
                "~/Home/Default.aspx"
            );
            routes.MapPageRoute(
                "AdminHome",
                "admin",
                "~/Admin/Default.aspx"
            );
        }
    }
}