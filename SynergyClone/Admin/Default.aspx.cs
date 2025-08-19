using System;
using System.Web;
using System.Web.Security;

namespace SynergyClone.Admin
{
    public partial class Default : System.Web.UI.Page
    {
        protected void Page_Load(object sender, EventArgs e)
        {
            if (!User.Identity.IsAuthenticated)
            {
                Response.Redirect("~/PXP2_Login_Admin.aspx");
                return;
            }
            // Optionally: check for staff role in database if you want to restrict further

            lblWelcome.Text = "Welcome to Admin Console, " + Server.HtmlEncode(User.Identity.Name) + "!";
        }
    }
}